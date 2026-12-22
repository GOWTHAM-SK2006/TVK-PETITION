from datetime import datetime, timedelta, timezone
from typing import List, Optional, Tuple
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.permissions import (
    ROLE_DEPARTMENT_OFFICER,
    ROLE_DISTRICT_COORDINATOR,
    ROLE_MINISTER,
    ROLE_PARTY_MEMBER,
    ROLE_SUPER_ADMIN,
)
from app.models.auth import User
from app.models.organization import SLAConfiguration
from app.models.petition import Notification, Petition, PetitionStatusHistory

# Complete 10-stage workflow + additional required statuses
ALL_STATUSES = [
    "DRAFT",
    "RECEIVED",
    "UNDER_REVIEW",
    "ASSIGNED_TO_PARTY_MEMBER",
    "FIELD_VERIFICATION",
    "FORWARDED_TO_DEPARTMENT",
    "IN_PROGRESS",
    "ACTION_TAKEN",
    "RESOLUTION_REVIEW",
    "RESOLVED",
    "REJECTED",
    "RETURNED_FOR_CORRECTION",
    "ADDITIONAL_INFO_REQUIRED",
    "ON_HOLD",
    "REOPENED",
]

ALLOWED_TRANSITIONS: dict[str, List[str]] = {
    "DRAFT": ["RECEIVED"],
    "RECEIVED": ["UNDER_REVIEW", "ASSIGNED_TO_PARTY_MEMBER", "FORWARDED_TO_DEPARTMENT", "RETURNED_FOR_CORRECTION", "ON_HOLD", "REJECTED"],
    "UNDER_REVIEW": ["ASSIGNED_TO_PARTY_MEMBER", "FORWARDED_TO_DEPARTMENT", "RETURNED_FOR_CORRECTION", "ADDITIONAL_INFO_REQUIRED", "ON_HOLD", "REJECTED"],
    "RETURNED_FOR_CORRECTION": ["RECEIVED", "UNDER_REVIEW", "DRAFT"],
    "ASSIGNED_TO_PARTY_MEMBER": ["FIELD_VERIFICATION", "FORWARDED_TO_DEPARTMENT", "ON_HOLD", "RETURNED_FOR_CORRECTION"],
    "FIELD_VERIFICATION": ["FORWARDED_TO_DEPARTMENT", "UNDER_REVIEW", "ADDITIONAL_INFO_REQUIRED", "ON_HOLD", "REJECTED"],
    "FORWARDED_TO_DEPARTMENT": ["IN_PROGRESS", "RETURNED_FOR_CORRECTION", "ADDITIONAL_INFO_REQUIRED", "ON_HOLD", "REJECTED"],
    "IN_PROGRESS": ["ACTION_TAKEN", "ADDITIONAL_INFO_REQUIRED", "ON_HOLD", "FORWARDED_TO_DEPARTMENT"],
    "ADDITIONAL_INFO_REQUIRED": ["UNDER_REVIEW", "FIELD_VERIFICATION", "IN_PROGRESS", "ON_HOLD", "REJECTED"],
    "ACTION_TAKEN": ["RESOLUTION_REVIEW", "IN_PROGRESS", "RESOLVED"],
    "RESOLUTION_REVIEW": ["RESOLVED", "IN_PROGRESS", "RETURNED_FOR_CORRECTION", "REJECTED"],
    "ON_HOLD": ["UNDER_REVIEW", "ASSIGNED_TO_PARTY_MEMBER", "FORWARDED_TO_DEPARTMENT", "IN_PROGRESS", "REJECTED"],
    "RESOLVED": ["REOPENED"],
    "REJECTED": ["REOPENED"],
    "REOPENED": ["UNDER_REVIEW", "ASSIGNED_TO_PARTY_MEMBER", "FORWARDED_TO_DEPARTMENT", "IN_PROGRESS"],
}

STATUS_LABELS_TA: dict[str, str] = {
    "DRAFT": "வரைவு",
    "RECEIVED": "பெறப்பட்டது",
    "UNDER_REVIEW": "பரிசீலனையில்",
    "ASSIGNED_TO_PARTY_MEMBER": "உறுப்பினருக்கு ஒதுக்கப்பட்டது",
    "FIELD_VERIFICATION": "கள ஆய்வு",
    "FORWARDED_TO_DEPARTMENT": "துறைக்கு அனுப்பப்பட்டது",
    "IN_PROGRESS": "நடைபெற்று வருகிறது",
    "ACTION_TAKEN": "நடவடிக்கை எடுக்கப்பட்டது",
    "RESOLUTION_REVIEW": "தீர்வு ஆய்வு",
    "RESOLVED": "தீர்க்கப்பட்டது",
    "REJECTED": "நிராகரிக்கப்பட்டது",
    "RETURNED_FOR_CORRECTION": "திருத்தத்திற்கு திருப்பப்பட்டது",
    "ADDITIONAL_INFO_REQUIRED": "கூடுதல் தகவல் தேவை",
    "ON_HOLD": "நிறுத்தி வைக்கப்பட்டுள்ளது",
    "REOPENED": "மீண்டும் திறக்கப்பட்டது",
}

DEFAULT_SLA_DAYS = {"NORMAL": 15, "HIGH": 7, "URGENT": 3, "CRITICAL": 1}


def compute_due_date(
    db: Session,
    priority: str,
    category_id: Optional[str] = None,
    department_id: Optional[str] = None,
    base_time: Optional[datetime] = None,
) -> Tuple[datetime, int]:
    """Calculates SLA due date from configurable DB rules (never hardcoded as statutory deadline)."""
    now = base_time or datetime.now(timezone.utc)
    configs = (
        db.query(SLAConfiguration)
        .filter(SLAConfiguration.priority == priority, SLAConfiguration.is_active.is_(True))
        .all()
    )
    selected_days = None
    for cfg in configs:
        if cfg.category_id == category_id and cfg.department_id == department_id and category_id and department_id:
            selected_days = cfg.target_days
            break
    if selected_days is None:
        for cfg in configs:
            if cfg.department_id == department_id and department_id and cfg.category_id is None:
                selected_days = cfg.target_days
                break
    if selected_days is None:
        for cfg in configs:
            if cfg.category_id is None and cfg.department_id is None:
                selected_days = cfg.target_days
                break
    if selected_days is None:
        selected_days = DEFAULT_SLA_DAYS.get(priority, 15)

    return now + timedelta(days=selected_days), selected_days


def get_allowed_next_statuses(current_status: str, role_code: str) -> List[str]:
    candidates = list(ALLOWED_TRANSITIONS.get(current_status, []))
    if role_code == ROLE_PARTY_MEMBER:
        return [s for s in candidates if s in {"FIELD_VERIFICATION", "FORWARDED_TO_DEPARTMENT", "ADDITIONAL_INFO_REQUIRED"}]
    if role_code == ROLE_DEPARTMENT_OFFICER:
        return [s for s in candidates if s in {"RECEIVED", "IN_PROGRESS", "ACTION_TAKEN", "RESOLUTION_REVIEW", "ADDITIONAL_INFO_REQUIRED"}]
    if role_code == ROLE_DISTRICT_COORDINATOR:
        return [s for s in candidates if s not in {"RESOLVED"}]
    return candidates


def create_notification(
    db: Session,
    user_id: Optional[str],
    petition_id: Optional[str],
    notification_type: str,
    title_en: str,
    title_ta: str,
    message_en: str,
    message_ta: str,
    is_demo: bool = False,
):
    if not user_id:
        return
    db.add(
        Notification(
            user_id=user_id,
            petition_id=petition_id,
            notification_type=notification_type,
            title_en=title_en,
            title_ta=title_ta,
            message_en=message_en,
            message_ta=message_ta,
            is_demo=is_demo,
        )
    )


def transition_petition_status(
    db: Session,
    petition: Petition,
    to_status: str,
    actor: User,
    remarks: Optional[str] = None,
    rejection_reason: Optional[str] = None,
    resolution_summary: Optional[str] = None,
) -> Petition:
    if to_status not in ALL_STATUSES:
        raise HTTPException(status_code=400, detail=f"Unknown status: {to_status}")

    from_status = petition.status
    allowed = get_allowed_next_statuses(from_status, actor.primary_role_code)
    if to_status not in allowed and actor.primary_role_code != ROLE_SUPER_ADMIN:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Transition from {from_status} to {to_status} is not permitted for role {actor.primary_role_code}.",
        )

    if to_status == "REJECTED":
        if actor.primary_role_code not in {ROLE_SUPER_ADMIN, ROLE_MINISTER}:
            raise HTTPException(status_code=403, detail="Only Super Admin or Minister/Dept Head can reject petitions.")
        if not (rejection_reason or remarks):
            raise HTTPException(status_code=400, detail="A mandatory rejection reason is required.")
        petition.rejection_reason = rejection_reason or remarks
        petition.closed_at = datetime.now(timezone.utc)
        petition.is_overdue = False

    if to_status == "RESOLVED":
        if actor.primary_role_code not in {ROLE_SUPER_ADMIN, ROLE_MINISTER}:
            raise HTTPException(status_code=403, detail="Only authorized reviewers (Admin / Minister / Dept Head) can mark petitions RESOLVED.")
        petition.resolved_at = datetime.now(timezone.utc)
        petition.closed_at = datetime.now(timezone.utc)
        petition.is_overdue = False
        if resolution_summary or remarks:
            petition.resolution_summary = resolution_summary or remarks

    if to_status == "RECEIVED" and not petition.submitted_at:
        petition.submitted_at = datetime.now(timezone.utc)
        if not petition.due_date:
            due, days = compute_due_date(db, petition.priority, petition.category_id, petition.department_id)
            petition.due_date = due
            petition.sla_days_applied = days

    if to_status == "REOPENED":
        petition.resolved_at = None
        petition.closed_at = None

    petition.status = to_status

    db.add(
        PetitionStatusHistory(
            petition_id=petition.id,
            from_status=from_status,
            to_status=to_status,
            changed_by_user_id=actor.id,
            remarks=remarks or rejection_reason or resolution_summary,
            metadata_json={"actor_role": actor.primary_role_code},
            is_demo=petition.is_demo,
        )
    )

    # Notify relevant stakeholders
    recipients = {
        petition.current_assignee_id,
        petition.current_minister_id,
        petition.current_coordinator_id,
        petition.current_party_member_id,
        petition.current_officer_id,
        petition.registered_by,
    }
    recipients.discard(actor.id)
    recipients.discard(None)
    status_ta = STATUS_LABELS_TA.get(to_status, to_status)
    for uid in recipients:
        create_notification(
            db,
            user_id=uid,
            petition_id=petition.id,
            notification_type=f"STATUS_{to_status}",
            title_en=f"{petition.reference_no} moved to {to_status.replace('_', ' ').title()}",
            title_ta=f"{petition.reference_no} நிலை: {status_ta}",
            message_en=remarks or f"Status updated from {from_status} to {to_status} by {actor.full_name}.",
            message_ta=remarks or f"{actor.full_name} அவர்களால் நிலை மாற்றப்பட்டது: {status_ta}.",
            is_demo=petition.is_demo,
        )
    return petition


def refresh_overdue_flags(db: Session) -> None:
    now = datetime.now(timezone.utc)
    open_petitions = (
        db.query(Petition)
        .filter(
            Petition.deleted_at.is_(None),
            Petition.due_date.isnot(None),
            Petition.status.notin_(["DRAFT", "RESOLVED", "REJECTED"]),
        )
        .all()
    )
    for p in open_petitions:
        due = p.due_date
        if due.tzinfo is None:
            due = due.replace(tzinfo=timezone.utc)
        p.is_overdue = due < now
