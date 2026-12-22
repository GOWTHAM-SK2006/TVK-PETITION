import math
from datetime import date, datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import Response
from sqlalchemy import asc, desc, func, or_
from sqlalchemy.orm import Session

from app.core.audit import log_audit
from app.core.database import get_db
from app.core.permissions import (
    ROLE_DEPARTMENT_OFFICER,
    ROLE_DISTRICT_COORDINATOR,
    ROLE_MINISTER,
    ROLE_SUPER_ADMIN,
    apply_petition_scope,
    can_access_petition,
    require_roles,
)
from app.core.security import get_current_user
from app.models.auth import User
from app.models.organization import DepartmentReferral
from app.models.petition import (
    ActionTakenReport,
    Citizen,
    Escalation,
    FieldVerificationReport,
    Petition,
    PetitionAssignment,
    PetitionDocument,
    PetitionRemark,
    PetitionStatusHistory,
)
from app.repositories.petition_repo import generate_reference_no
from app.schemas.common import PaginatedResponse
from app.schemas.petitions import (
    PetitionCreate,
    PetitionDetailOut,
    PetitionListItem,
    PetitionUpdate,
    RemarkCreate,
    StatusTransitionRequest,
)
from app.services.export_service import generate_csv_bytes, generate_excel_bytes, generate_pdf_bytes
from app.services.storage_service import storage_service
from app.services.workflow_service import (
    compute_due_date,
    get_allowed_next_statuses,
    refresh_overdue_flags,
    transition_petition_status,
)
from app.utils.validators import validate_mobile

router = APIRouter(prefix="/petitions", tags=["Petitions"])


def _user_brief(u: Optional[User]) -> Optional[dict]:
    if not u:
        return None
    return {"id": u.id, "full_name": u.full_name, "role": u.primary_role_code, "email": u.email, "designation": u.designation}


def _build_list_item(p: Petition, db: Session) -> PetitionListItem:
    doc_count = db.query(func.count(PetitionDocument.id)).filter(
        PetitionDocument.petition_id == p.id, PetitionDocument.deleted_at.is_(None)
    ).scalar() or 0
    return PetitionListItem(
        id=p.id,
        reference_no=p.reference_no,
        citizen_name=p.citizen.full_name if p.citizen else "",
        citizen_mobile=p.citizen.mobile if p.citizen else "",
        subject=p.subject,
        category_name=p.category.name_en if p.category else None,
        department_id=p.department_id,
        department_name=p.department.name_en if p.department else None,
        district_name=p.district.name_en if p.district else None,
        constituency_name=p.constituency.name_en if p.constituency else None,
        priority=p.priority,
        status=p.status,
        received_date=p.received_date,
        due_date=p.due_date,
        is_overdue=p.is_overdue,
        assigned_officer_name=(p.assignee.full_name if p.assignee else (p.officer.full_name if p.officer else None)),
        document_count=doc_count,
        is_demo=p.is_demo,
        created_at=p.created_at,
    )


def _filtered_query(
    db: Session,
    user: User,
    search: Optional[str],
    department_id: Optional[str],
    district_id: Optional[str],
    constituency_id: Optional[str],
    category_id: Optional[str],
    priority: Optional[str],
    status: Optional[str],
    overdue_only: bool,
    date_from: Optional[date],
    date_to: Optional[date],
):
    refresh_overdue_flags(db)
    db.flush()
    q = db.query(Petition).join(Citizen, Petition.citizen_id == Citizen.id).filter(Petition.deleted_at.is_(None))
    q = apply_petition_scope(q, user)

    if search:
        term = f"%{search.strip()}%"
        q = q.filter(
            or_(
                Petition.reference_no.ilike(term),
                Petition.subject.ilike(term),
                Citizen.full_name.ilike(term),
                Citizen.mobile.ilike(term),
            )
        )
    if department_id:
        q = q.filter(Petition.department_id == department_id)
    if district_id:
        q = q.filter(Petition.district_id == district_id)
    if constituency_id:
        q = q.filter(Petition.constituency_id == constituency_id)
    if category_id:
        q = q.filter(Petition.category_id == category_id)
    if priority:
        q = q.filter(Petition.priority == priority)
    if status:
        statuses = [s.strip() for s in status.split(",") if s.strip()]
        q = q.filter(Petition.status.in_(statuses))
    if overdue_only:
        q = q.filter(Petition.is_overdue.is_(True))
    if date_from:
        q = q.filter(Petition.received_date >= date_from)
    if date_to:
        q = q.filter(Petition.received_date <= date_to)
    return q


@router.get("", response_model=PaginatedResponse[PetitionListItem])
def list_petitions(
    search: Optional[str] = Query(None),
    department_id: Optional[str] = Query(None),
    district_id: Optional[str] = Query(None),
    constituency_id: Optional[str] = Query(None),
    category_id: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    overdue_only: bool = Query(False),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    sort_by: str = Query("created_at"),
    sort_dir: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(15, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = _filtered_query(
        db, current_user, search, department_id, district_id, constituency_id,
        category_id, priority, status, overdue_only, date_from, date_to,
    )
    sort_map = {
        "reference_no": Petition.reference_no,
        "received_date": Petition.received_date,
        "due_date": Petition.due_date,
        "priority": Petition.priority,
        "status": Petition.status,
        "created_at": Petition.created_at,
    }
    col = sort_map.get(sort_by, Petition.created_at)
    q = q.order_by(asc(col) if sort_dir.lower() == "asc" else desc(col))

    total = q.count()
    items = q.offset((page - 1) * page_size).limit(page_size).all()
    return PaginatedResponse(
        items=[_build_list_item(p, db) for p in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=max(math.ceil(total / page_size), 1),
    )


@router.get("/export")
def export_petitions(
    format: str = Query("csv", pattern="^(csv|xlsx|pdf)$"),
    search: Optional[str] = Query(None),
    department_id: Optional[str] = Query(None),
    district_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = _filtered_query(
        db, current_user, search, department_id, district_id, None, None, None, status, False, None, None
    )
    rows_data = q.order_by(desc(Petition.received_date)).limit(500).all()
    headers = ["Reference ID", "Citizen", "Mobile", "Subject", "Department", "District", "Priority", "Status", "Received Date", "Due Date"]
    rows = [
        [
            p.reference_no,
            p.citizen.full_name if p.citizen else "",
            p.citizen.mobile if p.citizen else "",
            p.subject,
            p.department.name_en if p.department else "",
            p.district.name_en if p.district else "",
            p.priority,
            p.status,
            p.received_date.isoformat() if p.received_date else "",
            p.due_date.strftime("%Y-%m-%d") if p.due_date else "",
        ]
        for p in rows_data
    ]
    if format == "csv":
        return Response(
            content=generate_csv_bytes(headers, rows),
            media_type="text/csv; charset=utf-8",
            headers={"Content-Disposition": "attachment; filename=tvk_petitions.csv"},
        )
    if format == "xlsx":
        return Response(
            content=generate_excel_bytes("Petitions Export", headers, rows),
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": "attachment; filename=tvk_petitions.xlsx"},
        )
    return Response(
        content=generate_pdf_bytes("Petitions Report", headers, rows),
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=tvk_petitions.pdf"},
    )


@router.post("", status_code=201)
def register_petition(
    payload: PetitionCreate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles([ROLE_SUPER_ADMIN, ROLE_MINISTER, ROLE_DISTRICT_COORDINATOR, ROLE_DEPARTMENT_OFFICER])
    ),
):
    mobile = validate_mobile(payload.citizen.mobile)
    citizen = Citizen(
        full_name=payload.citizen.full_name.strip(),
        mobile=mobile,
        alternate_mobile=payload.citizen.alternate_mobile,
        email=payload.citizen.email,
        door_number=payload.citizen.door_number,
        street=payload.citizen.street,
        village_town=payload.citizen.village_town,
        taluk_id=payload.citizen.taluk_id,
        taluk_name=payload.citizen.taluk_name,
        district_id=payload.citizen.district_id or payload.district_id,
        constituency_id=payload.citizen.constituency_id or payload.constituency_id,
        locality_id=payload.citizen.locality_id or payload.locality_id,
        pincode=payload.citizen.pincode,
        created_by=current_user.id,
        is_demo=current_user.is_demo,
    )
    db.add(citizen)
    db.flush()

    ref_no = generate_reference_no(db)
    initial_status = "DRAFT" if payload.save_as_draft else "RECEIVED"
    due_date, sla_days = compute_due_date(db, payload.priority, payload.category_id, payload.department_id)

    petition = Petition(
        reference_no=ref_no,
        citizen_id=citizen.id,
        category_id=payload.category_id,
        department_id=payload.department_id,
        district_id=payload.district_id or citizen.district_id,
        taluk_id=payload.taluk_id or citizen.taluk_id,
        constituency_id=payload.constituency_id or citizen.constituency_id,
        locality_id=payload.locality_id or citizen.locality_id,
        subject=payload.subject.strip(),
        description=payload.description.strip(),
        received_date=payload.received_date,
        received_location=payload.received_location,
        received_by_name=payload.received_by_name or current_user.full_name,
        petition_source=payload.petition_source,
        priority=payload.priority,
        status=initial_status,
        due_date=due_date if not payload.save_as_draft else None,
        sla_days_applied=sla_days if not payload.save_as_draft else None,
        requires_field_verification=payload.requires_field_verification,
        registered_by=current_user.id,
        current_officer_id=current_user.id if current_user.primary_role_code == ROLE_DEPARTMENT_OFFICER else None,
        submitted_at=None if payload.save_as_draft else datetime.now(timezone.utc),
        is_demo=current_user.is_demo,
    )
    db.add(petition)
    db.flush()

    db.add(PetitionStatusHistory(
        petition_id=petition.id,
        from_status=None,
        to_status=initial_status,
        changed_by_user_id=current_user.id,
        remarks="Saved as draft by staff" if payload.save_as_draft else "Physical letter received and registered by authorized staff",
        is_demo=petition.is_demo,
    ))
    log_audit(
        db, action="PETITION_REGISTERED", entity_type="petition", user=current_user,
        entity_id=petition.id, petition_id=petition.id,
        new_value={"reference_no": ref_no, "status": initial_status, "department_id": petition.department_id},
        request=request, is_demo=petition.is_demo,
    )
    db.commit()
    db.refresh(petition)
    return {"id": petition.id, "reference_no": petition.reference_no, "status": petition.status}


@router.get("/{petition_id}", response_model=PetitionDetailOut)
def get_petition_detail(
    petition_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    p = db.query(Petition).filter(Petition.id == petition_id, Petition.deleted_at.is_(None)).first()
    if not p:
        raise HTTPException(status_code=404, detail="Petition not found")
    if not can_access_petition(current_user, p):
        raise HTTPException(status_code=403, detail="You do not have permission to view this petition")

    docs = db.query(PetitionDocument).filter(PetitionDocument.petition_id == p.id, PetitionDocument.deleted_at.is_(None)).order_by(desc(PetitionDocument.created_at)).all()
    history = db.query(PetitionStatusHistory).filter(PetitionStatusHistory.petition_id == p.id).order_by(asc(PetitionStatusHistory.created_at)).all()
    assignments = db.query(PetitionAssignment).filter(PetitionAssignment.petition_id == p.id).order_by(desc(PetitionAssignment.assigned_at)).all()
    fvrs = db.query(FieldVerificationReport).filter(FieldVerificationReport.petition_id == p.id).order_by(desc(FieldVerificationReport.created_at)).all()
    atrs = db.query(ActionTakenReport).filter(ActionTakenReport.petition_id == p.id).order_by(desc(ActionTakenReport.created_at)).all()
    remarks = db.query(PetitionRemark).filter(PetitionRemark.petition_id == p.id).order_by(desc(PetitionRemark.created_at)).all()
    referrals = db.query(DepartmentReferral).filter(DepartmentReferral.petition_id == p.id).order_by(desc(DepartmentReferral.created_at)).all()
    escalations = db.query(Escalation).filter(Escalation.petition_id == p.id).order_by(desc(Escalation.created_at)).all()

    return PetitionDetailOut(
        id=p.id,
        reference_no=p.reference_no,
        citizen={
            "id": p.citizen.id,
            "full_name": p.citizen.full_name,
            "mobile": p.citizen.mobile,
            "alternate_mobile": p.citizen.alternate_mobile,
            "email": p.citizen.email,
            "door_number": p.citizen.door_number,
            "street": p.citizen.street,
            "village_town": p.citizen.village_town,
            "taluk_name": p.citizen.taluk_name,
            "pincode": p.citizen.pincode,
            "district_name": p.citizen.district.name_en if p.citizen.district else None,
            "constituency_name": p.citizen.constituency.name_en if p.citizen.constituency else None,
        } if p.citizen else {},
        subject=p.subject,
        description=p.description,
        category_id=p.category_id,
        category_name=p.category.name_en if p.category else None,
        department_id=p.department_id,
        department_name=p.department.name_en if p.department else None,
        department_type=p.department.department_type if p.department else None,
        district_id=p.district_id,
        district_name=p.district.name_en if p.district else None,
        constituency_id=p.constituency_id,
        constituency_name=p.constituency.name_en if p.constituency else None,
        received_date=p.received_date,
        received_location=p.received_location,
        received_by_name=p.received_by_name,
        petition_source=p.petition_source,
        priority=p.priority,
        status=p.status,
        due_date=p.due_date,
        sla_days_applied=p.sla_days_applied,
        is_overdue=p.is_overdue,
        rejection_reason=p.rejection_reason,
        resolution_summary=p.resolution_summary,
        requires_field_verification=p.requires_field_verification,
        assignments={
            "minister": _user_brief(p.minister),
            "coordinator": _user_brief(p.coordinator),
            "party_member": _user_brief(p.party_member),
            "officer": _user_brief(p.officer),
            "current_assignee": _user_brief(p.assignee),
            "registered_by": _user_brief(p.registrar),
        },
        assignment_history=[
            {
                "id": a.id,
                "assigned_to": a.assigned_to.full_name if a.assigned_to else None,
                "assigned_role_code": a.assigned_role_code,
                "assigned_by": a.assigned_by.full_name if a.assigned_by else None,
                "due_date": a.due_date.isoformat() if a.due_date else None,
                "priority": a.priority,
                "instructions": a.instructions,
                "assignment_status": a.assignment_status,
                "assigned_at": a.assigned_at.isoformat(),
            }
            for a in assignments
        ],
        documents=[
            {
                "id": d.id,
                "document_type": d.document_type,
                "file_name": d.file_name,
                "mime_type": d.mime_type,
                "file_size_bytes": d.file_size_bytes,
                "description": d.description,
                "uploaded_by": d.uploader.full_name if d.uploader else None,
                "created_at": d.created_at.isoformat(),
                "signed_url": storage_service.create_signed_url(d.id, d.storage_path, current_user.id),
            }
            for d in docs
        ],
        status_history=[
            {
                "id": h.id,
                "from_status": h.from_status,
                "to_status": h.to_status,
                "changed_by": h.changed_by.full_name if h.changed_by else "System",
                "remarks": h.remarks,
                "created_at": h.created_at.isoformat(),
            }
            for h in history
        ],
        field_verifications=[
            {
                "id": f.id,
                "submitted_by": f.submitted_by.full_name if f.submitted_by else None,
                "visit_date": f.visit_date.isoformat(),
                "location_details": f.location_details,
                "findings": f.findings,
                "citizen_feedback": f.citizen_feedback,
                "recommendation": f.recommendation,
                "verification_status": f.verification_status,
                "reviewer_remarks": f.reviewer_remarks,
                "created_at": f.created_at.isoformat(),
            }
            for f in fvrs
        ],
        action_reports=[
            {
                "id": r.id,
                "submitted_by": r.submitted_by.full_name if r.submitted_by else None,
                "department_name": r.department.name_en if r.department else None,
                "action_date": r.action_date.isoformat(),
                "action_summary": r.action_summary,
                "action_details": r.action_details,
                "outcome": r.outcome,
                "external_reference_no": r.external_reference_no,
                "review_status": r.review_status,
                "reviewer_remarks": r.reviewer_remarks,
                "created_at": r.created_at.isoformat(),
            }
            for r in atrs
        ],
        remarks=[
            {
                "id": rm.id,
                "author": rm.author.full_name if rm.author else "System",
                "author_role": rm.author.primary_role_code if rm.author else None,
                "remark_type": rm.remark_type,
                "content": rm.content,
                "created_at": rm.created_at.isoformat(),
            }
            for rm in remarks
        ],
        referrals=[
            {
                "id": rf.id,
                "referral_type": rf.referral_type,
                "external_authority_name": rf.external_authority_name,
                "external_letter_ref_no": rf.external_letter_ref_no,
                "referred_date": rf.referred_date.isoformat(),
                "response_status": rf.response_status,
                "remarks": rf.remarks,
            }
            for rf in referrals
        ],
        escalations=[
            {
                "id": e.id,
                "escalation_level": e.escalation_level,
                "reason": e.reason,
                "status": e.status,
                "created_at": e.created_at.isoformat(),
            }
            for e in escalations
        ],
        allowed_next_statuses=get_allowed_next_statuses(p.status, current_user.primary_role_code),
        is_demo=p.is_demo,
        created_at=p.created_at,
        updated_at=p.updated_at,
    )


@router.put("/{petition_id}")
def update_petition(
    petition_id: str,
    payload: PetitionUpdate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles([ROLE_SUPER_ADMIN, ROLE_MINISTER, ROLE_DISTRICT_COORDINATOR, ROLE_DEPARTMENT_OFFICER])),
):
    p = db.query(Petition).filter(Petition.id == petition_id, Petition.deleted_at.is_(None)).first()
    if not p:
        raise HTTPException(status_code=404, detail="Petition not found")
    if p.status not in {"DRAFT", "RETURNED_FOR_CORRECTION"} and current_user.primary_role_code != ROLE_SUPER_ADMIN:
        raise HTTPException(status_code=400, detail="Only Draft or Returned petitions can be edited.")

    data = payload.model_dump(exclude_unset=True, exclude={"citizen"})
    for k, v in data.items():
        setattr(p, k, v)
    if payload.citizen and p.citizen:
        for ck, cv in payload.citizen.model_dump(exclude_unset=True).items():
            if ck == "mobile":
                cv = validate_mobile(cv)
            setattr(p.citizen, ck, cv)

    log_audit(db, action="PETITION_EDITED", entity_type="petition", user=current_user, entity_id=p.id, petition_id=p.id, new_value=data, request=request)
    db.commit()
    return {"id": p.id, "reference_no": p.reference_no, "status": p.status}


@router.post("/{petition_id}/status")
def change_petition_status(
    petition_id: str,
    payload: StatusTransitionRequest,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    p = db.query(Petition).filter(Petition.id == petition_id, Petition.deleted_at.is_(None)).first()
    if not p:
        raise HTTPException(status_code=404, detail="Petition not found")
    if not can_access_petition(current_user, p):
        raise HTTPException(status_code=403, detail="Access denied for this petition")

    prev = p.status
    transition_petition_status(
        db, petition=p, to_status=payload.to_status, actor=current_user,
        remarks=payload.remarks, rejection_reason=payload.rejection_reason,
        resolution_summary=payload.resolution_summary,
    )
    log_audit(
        db, action="PETITION_STATUS_CHANGED", entity_type="petition", user=current_user,
        entity_id=p.id, petition_id=p.id,
        previous_value={"status": prev}, new_value={"status": p.status, "remarks": payload.remarks},
        request=request, is_demo=p.is_demo,
    )
    db.commit()
    return {"id": p.id, "reference_no": p.reference_no, "status": p.status}


@router.post("/{petition_id}/remarks", status_code=201)
def add_remark(
    petition_id: str,
    payload: RemarkCreate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    p = db.query(Petition).filter(Petition.id == petition_id, Petition.deleted_at.is_(None)).first()
    if not p:
        raise HTTPException(status_code=404, detail="Petition not found")
    if not can_access_petition(current_user, p):
        raise HTTPException(status_code=403, detail="Access denied")

    remark = PetitionRemark(
        petition_id=p.id,
        author_user_id=current_user.id,
        remark_type=payload.remark_type,
        content=payload.content.strip(),
        is_visible_to_lower_roles=payload.is_visible_to_lower_roles,
        is_demo=p.is_demo,
    )
    db.add(remark)
    db.flush()
    log_audit(db, action="PETITION_REMARK_ADDED", entity_type="petition_remark", user=current_user, entity_id=remark.id, petition_id=p.id, request=request)
    db.commit()
    return {"id": remark.id, "created_at": remark.created_at.isoformat()}
