from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import desc
from sqlalchemy.orm import Session

from app.core.audit import log_audit
from app.core.database import get_db
from app.core.permissions import (
    ROLE_DEPARTMENT_OFFICER,
    ROLE_DISTRICT_COORDINATOR,
    ROLE_MINISTER,
    ROLE_PARTY_MEMBER,
    ROLE_SUPER_ADMIN,
    apply_petition_scope,
    can_access_petition,
    require_roles,
)
from app.core.security import get_current_user
from app.models.auth import User
from app.models.petition import ActionTakenReport, FieldVerificationReport, Petition
from app.schemas.petitions import ActionTakenCreate, FieldVerificationCreate, ReportReviewRequest
from app.services.workflow_service import transition_petition_status

router = APIRouter(tags=["Verification & Action Taken"])


# ---------------- FIELD VERIFICATION REPORTS ----------------
@router.get("/verification/reports")
def list_field_verifications(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    scoped_ids = [p.id for p in apply_petition_scope(db.query(Petition).filter(Petition.deleted_at.is_(None)), current_user).all()]
    if not scoped_ids:
        return []
    rows = (
        db.query(FieldVerificationReport)
        .filter(FieldVerificationReport.petition_id.in_(scoped_ids))
        .order_by(desc(FieldVerificationReport.created_at))
        .all()
    )
    return [
        {
            "id": r.id,
            "petition_id": r.petition_id,
            "reference_no": r.petition.reference_no if r.petition else None,
            "subject": r.petition.subject if r.petition else None,
            "submitted_by": r.submitted_by.full_name if r.submitted_by else None,
            "visit_date": r.visit_date.isoformat(),
            "location_details": r.location_details,
            "findings": r.findings,
            "citizen_feedback": r.citizen_feedback,
            "recommendation": r.recommendation,
            "verification_status": r.verification_status,
            "reviewer_remarks": r.reviewer_remarks,
            "is_demo": r.is_demo,
            "created_at": r.created_at.isoformat(),
        }
        for r in rows
    ]


@router.post("/verification/reports", status_code=201)
def submit_field_verification(
    payload: FieldVerificationCreate,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles([ROLE_SUPER_ADMIN, ROLE_PARTY_MEMBER, ROLE_DISTRICT_COORDINATOR])),
):
    petition = db.query(Petition).filter(Petition.id == payload.petition_id, Petition.deleted_at.is_(None)).first()
    if not petition:
        raise HTTPException(status_code=404, detail="Petition not found")
    if not can_access_petition(user, petition):
        raise HTTPException(status_code=403, detail="Access denied")

    fvr = FieldVerificationReport(
        petition_id=petition.id,
        submitted_by_user_id=user.id,
        visit_date=payload.visit_date,
        location_details=payload.location_details,
        gps_latitude=payload.gps_latitude,
        gps_longitude=payload.gps_longitude,
        findings=payload.findings.strip(),
        citizen_feedback=payload.citizen_feedback,
        recommendation=payload.recommendation,
        verification_status="SUBMITTED",
        is_demo=petition.is_demo,
    )
    db.add(fvr)
    db.flush()

    if petition.status == "ASSIGNED_TO_PARTY_MEMBER":
        transition_petition_status(db, petition, "FIELD_VERIFICATION", user, remarks="Field verification report submitted.")

    log_audit(
        db, action="FIELD_VERIFICATION_SUBMITTED", entity_type="field_verification_report",
        user=user, entity_id=fvr.id, petition_id=petition.id, request=request,
    )
    db.commit()
    return {"id": fvr.id, "verification_status": fvr.verification_status}


@router.post("/verification/reports/{report_id}/review")
def review_field_verification(
    report_id: str,
    payload: ReportReviewRequest,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles([ROLE_SUPER_ADMIN, ROLE_MINISTER, ROLE_DISTRICT_COORDINATOR])),
):
    fvr = db.query(FieldVerificationReport).filter(FieldVerificationReport.id == report_id).first()
    if not fvr:
        raise HTTPException(status_code=404, detail="Report not found")
    fvr.verification_status = payload.decision
    fvr.reviewed_by_user_id = user.id
    fvr.reviewed_at = datetime.now(timezone.utc)
    fvr.reviewer_remarks = payload.reviewer_remarks

    petition = fvr.petition
    if petition and payload.decision == "APPROVED" and petition.status == "FIELD_VERIFICATION":
        try:
            transition_petition_status(db, petition, "FORWARDED_TO_DEPARTMENT", user, remarks=payload.reviewer_remarks or "Field verification approved.")
        except HTTPException:
            pass
    log_audit(
        db, action="FIELD_VERIFICATION_REVIEWED", entity_type="field_verification_report",
        user=user, entity_id=fvr.id, petition_id=fvr.petition_id,
        new_value={"decision": payload.decision}, request=request,
    )
    db.commit()
    return {"id": fvr.id, "verification_status": fvr.verification_status}


# ---------------- ACTION TAKEN REPORTS ----------------
@router.get("/action-taken/reports")
def list_action_reports(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    scoped_ids = [p.id for p in apply_petition_scope(db.query(Petition).filter(Petition.deleted_at.is_(None)), current_user).all()]
    if not scoped_ids:
        return []
    rows = (
        db.query(ActionTakenReport)
        .filter(ActionTakenReport.petition_id.in_(scoped_ids))
        .order_by(desc(ActionTakenReport.created_at))
        .all()
    )
    return [
        {
            "id": r.id,
            "petition_id": r.petition_id,
            "reference_no": r.petition.reference_no if r.petition else None,
            "subject": r.petition.subject if r.petition else None,
            "department_name": r.department.name_en if r.department else None,
            "submitted_by": r.submitted_by.full_name if r.submitted_by else None,
            "action_date": r.action_date.isoformat(),
            "action_summary": r.action_summary,
            "action_details": r.action_details,
            "outcome": r.outcome,
            "external_reference_no": r.external_reference_no,
            "review_status": r.review_status,
            "reviewer_remarks": r.reviewer_remarks,
            "is_demo": r.is_demo,
            "created_at": r.created_at.isoformat(),
        }
        for r in rows
    ]


@router.post("/action-taken/reports", status_code=201)
def submit_action_report(
    payload: ActionTakenCreate,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles([ROLE_SUPER_ADMIN, ROLE_DEPARTMENT_OFFICER, ROLE_MINISTER])),
):
    petition = db.query(Petition).filter(Petition.id == payload.petition_id, Petition.deleted_at.is_(None)).first()
    if not petition:
        raise HTTPException(status_code=404, detail="Petition not found")
    if not can_access_petition(user, petition):
        raise HTTPException(status_code=403, detail="Access denied")

    atr = ActionTakenReport(
        petition_id=petition.id,
        submitted_by_user_id=user.id,
        department_id=user.department_id or petition.department_id,
        action_date=payload.action_date,
        action_summary=payload.action_summary.strip(),
        action_details=payload.action_details.strip(),
        outcome=payload.outcome,
        external_reference_no=payload.external_reference_no,
        review_status="PENDING_REVIEW",
        is_demo=petition.is_demo,
    )
    db.add(atr)
    db.flush()

    target_status = None
    if payload.outcome in {"READY_FOR_REVIEW", "COMPLETED"} and petition.status in {"FORWARDED_TO_DEPARTMENT", "IN_PROGRESS", "ACTION_TAKEN"}:
        target_status = "ACTION_TAKEN" if petition.status in {"FORWARDED_TO_DEPARTMENT", "IN_PROGRESS"} else "RESOLUTION_REVIEW"
    elif payload.outcome == "IN_PROGRESS" and petition.status == "FORWARDED_TO_DEPARTMENT":
        target_status = "IN_PROGRESS"
    elif payload.outcome == "ADDITIONAL_INFO_REQUIRED":
        target_status = "ADDITIONAL_INFO_REQUIRED"

    if target_status:
        try:
            transition_petition_status(db, petition, target_status, user, remarks=payload.action_summary)
        except HTTPException:
            pass

    log_audit(
        db, action="ACTION_TAKEN_SUBMITTED", entity_type="action_taken_report",
        user=user, entity_id=atr.id, petition_id=petition.id, request=request,
    )
    db.commit()
    return {"id": atr.id, "outcome": atr.outcome, "petition_status": petition.status}


@router.post("/action-taken/reports/{report_id}/review")
def review_action_report(
    report_id: str,
    payload: ReportReviewRequest,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles([ROLE_SUPER_ADMIN, ROLE_MINISTER])),
):
    atr = db.query(ActionTakenReport).filter(ActionTakenReport.id == report_id).first()
    if not atr:
        raise HTTPException(status_code=404, detail="Action-taken report not found")
    atr.review_status = payload.decision
    atr.reviewed_by_user_id = user.id
    atr.reviewed_at = datetime.now(timezone.utc)
    atr.reviewer_remarks = payload.reviewer_remarks

    petition = atr.petition
    if petition:
        if payload.decision == "APPROVED":
            try:
                transition_petition_status(db, petition, "RESOLVED", user, resolution_summary=payload.reviewer_remarks or atr.action_summary)
            except HTTPException:
                pass
        elif payload.decision == "RETURNED":
            try:
                transition_petition_status(db, petition, "IN_PROGRESS", user, remarks=payload.reviewer_remarks or "Returned for additional action.")
            except HTTPException:
                pass

    log_audit(
        db, action="ACTION_TAKEN_REVIEWED", entity_type="action_taken_report",
        user=user, entity_id=atr.id, petition_id=atr.petition_id,
        new_value={"decision": payload.decision}, request=request,
    )
    db.commit()
    return {"id": atr.id, "review_status": atr.review_status}
