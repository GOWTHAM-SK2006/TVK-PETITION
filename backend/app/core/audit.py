from typing import Any, Optional
from fastapi import Request
from sqlalchemy.orm import Session

from app.models.auth import User
from app.models.petition import AuditLog


def log_audit(
    db: Session,
    action: str,
    entity_type: str,
    user: Optional[User] = None,
    entity_id: Optional[str] = None,
    petition_id: Optional[str] = None,
    previous_value: Optional[dict[str, Any]] = None,
    new_value: Optional[dict[str, Any]] = None,
    request: Optional[Request] = None,
    is_demo: bool = False,
) -> AuditLog:
    ip_address = None
    user_agent = None
    if request is not None:
        forwarded = request.headers.get("x-forwarded-for")
        ip_address = forwarded.split(",")[0].strip() if forwarded else (request.client.host if request.client else None)
        user_agent = request.headers.get("user-agent")

    entry = AuditLog(
        user_id=user.id if user else None,
        actor_email=user.email if user else None,
        actor_role=user.primary_role_code if user else None,
        action=action,
        entity_type=entity_type,
        entity_id=str(entity_id) if entity_id else None,
        petition_id=str(petition_id) if petition_id else None,
        previous_value=previous_value,
        new_value=new_value,
        ip_address=ip_address,
        user_agent=user_agent,
        is_demo=is_demo,
    )
    db.add(entry)
    return entry
