from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request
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
from app.models.petition import Petition, PetitionAssignment
from app.schemas.petitions import AssignmentCreate
from app.services.workflow_service import create_notification, transition_petition_status

router = APIRouter(prefix="/assignments", tags=["Assignments"])


@router.get("")
def list_assignments(
    my_only: bool = Query(False),
    status: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = db.query(PetitionAssignment).join(Petition, PetitionAssignment.petition_id == Petition.id).filter(Petition.deleted_at.is_(None))
    if my_only or current_user.primary_role_code in {ROLE_PARTY_MEMBER, ROLE_DEPARTMENT_OFFICER}:
        q = q.filter(PetitionAssignment.assigned_to_user_id == current_user.id)
    else:
        scoped_ids = [p.id for p in apply_petition_scope(db.query(Petition).filter(Petition.deleted_at.is_(None)), current_user).all()]
        q = q.filter(PetitionAssignment.petition_id.in_(scoped_ids)) if scoped_ids else q.filter(PetitionAssignment.id == None)  # noqa: E711
    if status:
        q = q.filter(PetitionAssignment.assignment_status == status)

    rows = q.order_by(desc(PetitionAssignment.assigned_at)).limit(200).all()
    return [
        {
            "id": a.id,
            "petition_id": a.petition_id,
            "reference_no": a.petition.reference_no if a.petition else None,
            "subject": a.petition.subject if a.petition else None,
            "petition_status": a.petition.status if a.petition else None,
            "assigned_to_user_id": a.assigned_to_user_id,
            "assigned_to_name": a.assigned_to.full_name if a.assigned_to else None,
            "assigned_role_code": a.assigned_role_code,
            "assigned_by_name": a.assigned_by.full_name if a.assigned_by else None,
            "due_date": a.due_date.isoformat() if a.due_date else None,
            "priority": a.priority,
            "instructions": a.instructions,
            "assignment_status": a.assignment_status,
            "assigned_at": a.assigned_at.isoformat(),
        }
        for a in rows
    ]


@router.post("", status_code=201)
def assign_petition(
    payload: AssignmentCreate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_roles([ROLE_SUPER_ADMIN, ROLE_MINISTER, ROLE_DISTRICT_COORDINATOR])),
):
    petition = db.query(Petition).filter(Petition.id == payload.petition_id, Petition.deleted_at.is_(None)).first()
    if not petition:
        raise HTTPException(status_code=404, detail="Petition not found")
    if not can_access_petition(actor, petition):
        raise HTTPException(status_code=403, detail="Access denied for this petition")

    target = db.query(User).filter(User.id == payload.assigned_to_user_id, User.is_active.is_(True), User.deleted_at.is_(None)).first()
    if not target:
        raise HTTPException(status_code=404, detail="Target user not found or inactive")

    # Mark previous active assignments of same role as REASSIGNED
    db.query(PetitionAssignment).filter(
        PetitionAssignment.petition_id == petition.id,
        PetitionAssignment.assigned_role_code == target.primary_role_code,
        PetitionAssignment.assignment_status == "ACTIVE",
    ).update({"assignment_status": "REASSIGNED", "completed_at": datetime.now(timezone.utc)})

    if payload.priority:
        petition.priority = payload.priority
    if payload.due_date:
        petition.due_date = payload.due_date

    assignment = PetitionAssignment(
        petition_id=petition.id,
        assigned_to_user_id=target.id,
        assigned_role_code=target.primary_role_code,
        assigned_by_user_id=actor.id,
        department_id=target.department_id or petition.department_id,
        due_date=payload.due_date or petition.due_date,
        priority=payload.priority or petition.priority,
        instructions=payload.instructions,
        assignment_status="ACTIVE",
        is_demo=petition.is_demo,
    )
    db.add(assignment)

    petition.current_assignee_id = target.id
    if target.primary_role_code == ROLE_PARTY_MEMBER:
        petition.current_party_member_id = target.id
        next_status = payload.transition_status or "ASSIGNED_TO_PARTY_MEMBER"
    elif target.primary_role_code == ROLE_DEPARTMENT_OFFICER:
        petition.current_officer_id = target.id
        next_status = payload.transition_status or "FORWARDED_TO_DEPARTMENT"
    elif target.primary_role_code == ROLE_DISTRICT_COORDINATOR:
        petition.current_coordinator_id = target.id
        next_status = payload.transition_status
    elif target.primary_role_code == ROLE_MINISTER:
        petition.current_minister_id = target.id
        next_status = payload.transition_status or "UNDER_REVIEW"
    else:
        next_status = payload.transition_status

    if next_status and next_status != petition.status:
        try:
            transition_petition_status(
                db, petition=petition, to_status=next_status, actor=actor,
                remarks=payload.instructions or f"Assigned to {target.full_name} ({target.primary_role_code})",
            )
        except HTTPException:
            pass

    create_notification(
        db,
        user_id=target.id,
        petition_id=petition.id,
        notification_type="PETITION_ASSIGNED",
        title_en=f"New Assignment: {petition.reference_no}",
        title_ta=f"புதிய பணி ஒதுக்கீடு: {petition.reference_no}",
        message_en=payload.instructions or f"You have been assigned petition {petition.reference_no}.",
        message_ta=payload.instructions or f"மனு {petition.reference_no} உங்களுக்கு ஒதுக்கப்பட்டுள்ளது.",
        is_demo=petition.is_demo,
    )
    log_audit(
        db, action="PETITION_ASSIGNED", entity_type="petition_assignment", user=actor,
        entity_id=assignment.id, petition_id=petition.id,
        new_value={"assigned_to": target.email, "role": target.primary_role_code, "instructions": payload.instructions},
        request=request, is_demo=petition.is_demo,
    )
    db.commit()
    return {"id": assignment.id, "petition_id": petition.id, "assigned_to": target.full_name, "status": petition.status}
