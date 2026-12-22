from typing import Iterable, Set
from fastapi import Depends, HTTPException, status
from sqlalchemy import or_
from sqlalchemy.orm import Query

from app.core.security import get_current_user
from app.models.auth import User
from app.models.petition import Petition

# Canonical Role Codes
ROLE_SUPER_ADMIN = "SUPER_ADMIN"
ROLE_MINISTER = "MINISTER"
ROLE_PARTY_MEMBER = "PARTY_MEMBER"
ROLE_DISTRICT_COORDINATOR = "DISTRICT_COORDINATOR"
ROLE_DEPARTMENT_OFFICER = "DEPARTMENT_OFFICER"

ALL_ROLES = {
    ROLE_SUPER_ADMIN,
    ROLE_MINISTER,
    ROLE_PARTY_MEMBER,
    ROLE_DISTRICT_COORDINATOR,
    ROLE_DEPARTMENT_OFFICER,
}

# Server-enforced RBAC permission matrix (never trusts frontend role claims)
ROLE_PERMISSIONS: dict[str, Set[str]] = {
    ROLE_SUPER_ADMIN: {
        "petitions:read_all", "petitions:read_scoped", "petitions:create",
        "petitions:edit_draft", "petitions:transition", "petitions:assign",
        "petitions:approve_resolution", "verification:submit", "action_taken:submit",
        "documents:upload", "documents:view", "departments:manage",
        "ministers:manage", "users:manage", "geography:manage",
        "reports:view", "audit:view", "settings:manage",
    },
    ROLE_MINISTER: {
        "petitions:read_scoped", "petitions:create", "petitions:edit_draft",
        "petitions:transition", "petitions:assign", "petitions:approve_resolution",
        "documents:upload", "documents:view", "reports:view",
    },
    ROLE_DISTRICT_COORDINATOR: {
        "petitions:read_scoped", "petitions:create", "petitions:transition",
        "petitions:assign", "documents:upload", "documents:view", "reports:view",
    },
    ROLE_PARTY_MEMBER: {
        "petitions:read_scoped", "verification:submit",
        "documents:upload", "documents:view",
    },
    ROLE_DEPARTMENT_OFFICER: {
        "petitions:read_scoped", "petitions:create", "petitions:edit_draft",
        "petitions:transition", "action_taken:submit",
        "documents:upload", "documents:view",
    },
}


def has_permission(user: User, permission: str) -> bool:
    return permission in ROLE_PERMISSIONS.get(user.primary_role_code, set())


def require_roles(allowed_roles: Iterable[str]):
    allowed = set(allowed_roles)

    def _checker(current_user: User = Depends(get_current_user)) -> User:
        if current_user.primary_role_code not in allowed:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied. Required role: {', '.join(sorted(allowed))}",
            )
        return current_user

    return _checker


def require_permission(permission: str):
    def _checker(current_user: User = Depends(get_current_user)) -> User:
        if not has_permission(current_user, permission):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Missing required permission: {permission}",
            )
        return current_user

    return _checker


def apply_petition_scope(query: Query, user: User) -> Query:
    """Restricts petition queries strictly to the authenticated user's RBAC scope."""
    role = user.primary_role_code
    if role == ROLE_SUPER_ADMIN:
        return query
    if role == ROLE_MINISTER:
        if user.department_id:
            return query.filter(
                or_(
                    Petition.department_id == user.department_id,
                    Petition.current_minister_id == user.id,
                )
            )
        return query.filter(Petition.current_minister_id == user.id)
    if role == ROLE_DISTRICT_COORDINATOR:
        filters = [Petition.current_coordinator_id == user.id, Petition.registered_by == user.id]
        if user.district_id:
            filters.append(Petition.district_id == user.district_id)
        if user.constituency_id:
            filters.append(Petition.constituency_id == user.constituency_id)
        return query.filter(or_(*filters))
    if role == ROLE_PARTY_MEMBER:
        return query.filter(
            or_(
                Petition.current_party_member_id == user.id,
                Petition.current_assignee_id == user.id,
            )
        )
    if role == ROLE_DEPARTMENT_OFFICER:
        filters = [
            Petition.current_officer_id == user.id,
            Petition.current_assignee_id == user.id,
            Petition.registered_by == user.id,
        ]
        if user.department_id:
            filters.append(Petition.department_id == user.department_id)
        return query.filter(or_(*filters))
    return query.filter(Petition.id == None)  # noqa: E711


def can_access_petition(user: User, petition: Petition) -> bool:
    role = user.primary_role_code
    if role == ROLE_SUPER_ADMIN:
        return True
    if role == ROLE_MINISTER:
        return petition.department_id == user.department_id or petition.current_minister_id == user.id
    if role == ROLE_DISTRICT_COORDINATOR:
        return (
            petition.current_coordinator_id == user.id
            or petition.registered_by == user.id
            or (user.district_id is not None and petition.district_id == user.district_id)
            or (user.constituency_id is not None and petition.constituency_id == user.constituency_id)
        )
    if role == ROLE_PARTY_MEMBER:
        return petition.current_party_member_id == user.id or petition.current_assignee_id == user.id
    if role == ROLE_DEPARTMENT_OFFICER:
        return (
            petition.current_officer_id == user.id
            or petition.current_assignee_id == user.id
            or petition.registered_by == user.id
            or (user.department_id is not None and petition.department_id == user.department_id)
        )
    return False
