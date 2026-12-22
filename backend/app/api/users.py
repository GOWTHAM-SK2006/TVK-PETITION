from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.api.auth import serialize_user
from app.core.audit import log_audit
from app.core.database import get_db
from app.core.permissions import ALL_ROLES, ROLE_MINISTER, ROLE_SUPER_ADMIN, require_roles
from app.core.security import get_current_user, hash_password
from app.models.auth import MinisterProfile, Role, User
from app.models.petition import Petition
from app.schemas.auth import UserSummary
from app.schemas.users import MinisterProfileCreate, MinisterProfileUpdate, UserCreate, UserUpdate

router = APIRouter(tags=["Users & Ministers"])


@router.get("/roles")
def list_roles(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    roles = db.query(Role).order_by(Role.code).all()
    return [
        {"id": r.id, "code": r.code, "name_en": r.name_en, "name_ta": r.name_ta, "description": r.description}
        for r in roles
    ]


@router.get("/users", response_model=List[UserSummary])
def list_users(
    role: Optional[str] = Query(None),
    department_id: Optional[str] = Query(None),
    district_id: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    include_inactive: bool = Query(True),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles([ROLE_SUPER_ADMIN, ROLE_MINISTER, "DISTRICT_COORDINATOR"])),
):
    q = db.query(User).filter(User.deleted_at.is_(None))
    if not include_inactive:
        q = q.filter(User.is_active.is_(True))
    if role:
        q = q.filter(User.primary_role_code == role)
    if department_id:
        q = q.filter(User.department_id == department_id)
    if district_id:
        q = q.filter(User.district_id == district_id)
    if search:
        term = f"%{search.strip()}%"
        q = q.filter(or_(User.full_name.ilike(term), User.email.ilike(term), User.username.ilike(term)))
    return [serialize_user(u) for u in q.order_by(User.full_name).all()]


@router.post("/users", response_model=UserSummary, status_code=201)
def create_user(
    payload: UserCreate,
    request: Request,
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles([ROLE_SUPER_ADMIN])),
):
    if payload.primary_role_code not in ALL_ROLES:
        raise HTTPException(status_code=400, detail="Invalid role code")
    exists = db.query(User).filter(
        or_(User.email == payload.email.lower(), User.username == payload.username.lower())
    ).first()
    if exists:
        raise HTTPException(status_code=409, detail="Username or email already exists")

    user = User(
        username=payload.username.strip().lower(),
        email=payload.email.strip().lower(),
        password_hash=hash_password(payload.password),
        full_name=payload.full_name.strip(),
        full_name_ta=payload.full_name_ta,
        mobile=payload.mobile,
        designation=payload.designation,
        primary_role_code=payload.primary_role_code,
        department_id=payload.department_id,
        district_id=payload.district_id,
        constituency_id=payload.constituency_id,
        preferred_language=payload.preferred_language,
        is_demo=payload.is_demo,
        is_active=True,
    )
    db.add(user)
    db.flush()
    log_audit(
        db, action="USER_CREATED", entity_type="user", user=admin, entity_id=user.id,
        new_value={"email": user.email, "role": user.primary_role_code}, request=request,
    )
    db.commit()
    db.refresh(user)
    return serialize_user(user)


@router.put("/users/{user_id}", response_model=UserSummary)
def update_user(
    user_id: str,
    payload: UserUpdate,
    request: Request,
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles([ROLE_SUPER_ADMIN])),
):
    user = db.query(User).filter(User.id == user_id, User.deleted_at.is_(None)).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    prev = {"role": user.primary_role_code, "is_active": user.is_active, "department_id": user.department_id}

    for field, val in payload.model_dump(exclude_unset=True).items():
        if field == "primary_role_code" and val not in ALL_ROLES:
            raise HTTPException(status_code=400, detail="Invalid role code")
        setattr(user, field, val)

    log_audit(
        db, action="USER_UPDATED", entity_type="user", user=admin, entity_id=user.id,
        previous_value=prev, new_value=payload.model_dump(exclude_unset=True), request=request,
    )
    db.commit()
    db.refresh(user)
    return serialize_user(user)


@router.get("/ministers")
def list_ministers(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    profiles = db.query(MinisterProfile).filter(MinisterProfile.deleted_at.is_(None)).all()
    results = []
    for mp in profiles:
        total = db.query(func.count(Petition.id)).filter(
            Petition.department_id == mp.department_id, Petition.deleted_at.is_(None)
        ).scalar() or 0 if mp.department_id else 0
        resolved = db.query(func.count(Petition.id)).filter(
            Petition.department_id == mp.department_id, Petition.status == "RESOLVED", Petition.deleted_at.is_(None)
        ).scalar() or 0 if mp.department_id else 0
        overdue = db.query(func.count(Petition.id)).filter(
            Petition.department_id == mp.department_id, Petition.is_overdue.is_(True), Petition.deleted_at.is_(None)
        ).scalar() or 0 if mp.department_id else 0
        staff_count = db.query(func.count(User.id)).filter(
            User.department_id == mp.department_id, User.deleted_at.is_(None), User.is_active.is_(True)
        ).scalar() or 0 if mp.department_id else 0

        results.append({
            "id": mp.id,
            "user_id": mp.user_id,
            "full_name": mp.user.full_name if mp.user else "",
            "full_name_ta": mp.user.full_name_ta if mp.user else None,
            "email": mp.contact_email or (mp.user.email if mp.user else None),
            "phone": mp.contact_phone or (mp.user.mobile if mp.user else None),
            "department_id": mp.department_id,
            "department_name": mp.department.name_en if mp.department else None,
            "designation_en": mp.designation_en,
            "designation_ta": mp.designation_ta,
            "portfolio_note": mp.portfolio_note,
            "office_address": mp.office_address,
            "is_active": mp.is_active,
            "is_demo": mp.is_demo,
            "stats": {
                "total_petitions": total,
                "resolved": resolved,
                "pending": max(total - resolved, 0),
                "overdue": overdue,
                "staff_count": staff_count,
            },
        })
    return results


@router.post("/ministers", status_code=201)
def create_minister_profile(
    payload: MinisterProfileCreate,
    request: Request,
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles([ROLE_SUPER_ADMIN])),
):
    user = db.query(User).filter(User.id == payload.user_id, User.deleted_at.is_(None)).first()
    if not user:
        raise HTTPException(status_code=404, detail="Referenced user not found")
    existing = db.query(MinisterProfile).filter(MinisterProfile.user_id == payload.user_id).first()
    if existing:
        raise HTTPException(status_code=409, detail="Minister profile already exists for this user")

    mp = MinisterProfile(**payload.model_dump())
    db.add(mp)
    db.flush()
    log_audit(db, action="MINISTER_PROFILE_CREATED", entity_type="minister_profile", user=admin, entity_id=mp.id, request=request)
    db.commit()
    db.refresh(mp)
    return {"id": mp.id, "user_id": mp.user_id, "designation_en": mp.designation_en}


@router.put("/ministers/{profile_id}")
def update_minister_profile(
    profile_id: str,
    payload: MinisterProfileUpdate,
    request: Request,
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles([ROLE_SUPER_ADMIN])),
):
    mp = db.query(MinisterProfile).filter(MinisterProfile.id == profile_id, MinisterProfile.deleted_at.is_(None)).first()
    if not mp:
        raise HTTPException(status_code=404, detail="Minister profile not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(mp, k, v)
    log_audit(db, action="MINISTER_PROFILE_UPDATED", entity_type="minister_profile", user=admin, entity_id=mp.id, request=request)
    db.commit()
    return {"id": mp.id, "is_active": mp.is_active}
