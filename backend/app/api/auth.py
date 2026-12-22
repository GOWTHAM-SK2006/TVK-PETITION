from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Request, status
from jose import JWTError, jwt
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.core.audit import log_audit
from app.core.config import settings
from app.core.database import get_db
from app.core.security import (
    create_access_token,
    create_reset_token,
    get_current_user,
    hash_password,
    verify_password,
)
from app.models.auth import User
from app.schemas.auth import (
    ChangePasswordRequest,
    DemoSwitchRequest,
    ForgotPasswordRequest,
    LoginRequest,
    ProfileUpdateRequest,
    ResetPasswordRequest,
    TokenResponse,
    UserSummary,
)
from app.schemas.common import MessageResponse

router = APIRouter(prefix="/auth", tags=["Authentication"])


def serialize_user(user: User) -> UserSummary:
    return UserSummary(
        id=user.id,
        username=user.username,
        email=user.email,
        full_name=user.full_name,
        full_name_ta=user.full_name_ta,
        mobile=user.mobile,
        designation=user.designation,
        primary_role_code=user.primary_role_code,
        department_id=user.department_id,
        department_name=user.department.name_en if user.department else None,
        district_id=user.district_id,
        district_name=user.district.name_en if user.district else None,
        constituency_id=user.constituency_id,
        constituency_name=user.constituency.name_en if user.constituency else None,
        preferred_language=user.preferred_language or "en",
        is_active=user.is_active,
        is_demo=user.is_demo,
        last_login_at=user.last_login_at,
    )


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, request: Request, db: Session = Depends(get_db)):
    ident = payload.identifier.strip().lower()
    user = (
        db.query(User)
        .filter(
            User.deleted_at.is_(None),
            or_(User.email == ident, User.username == ident),
        )
        .first()
    )
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username/email or password",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is deactivated. Please contact the administrator.",
        )

    user.last_login_at = datetime.now(timezone.utc)
    log_audit(db, action="USER_LOGIN", entity_type="user", user=user, entity_id=user.id, request=request, is_demo=user.is_demo)
    db.commit()
    db.refresh(user)

    token = create_access_token(user)
    return TokenResponse(
        access_token=token,
        user=serialize_user(user),
        demo_mode=settings.DEMO_MODE and not settings.is_production,
    )


@router.get("/config")
def auth_config():
    return {
        "allow_quick_enter": bool(settings.ALLOW_QUICK_ENTER),
        "demo_mode": settings.DEMO_MODE and not settings.is_production,
    }


@router.post("/quick-enter", response_model=TokenResponse)
def quick_enter(request: Request, db: Session = Depends(get_db)):
    """
    One-click dashboard entry when ALLOW_QUICK_ENTER=true (default for preview/demo).
    Set ALLOW_QUICK_ENTER=false in Railway Variables before storing real citizen data.
    Never exposes raw credentials to frontend JavaScript.
    """
    if not settings.ALLOW_QUICK_ENTER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Quick enter is disabled. Please sign in with your email and password.",
        )
    user = (
        db.query(User)
        .filter(
            User.deleted_at.is_(None),
            User.is_active.is_(True),
            User.primary_role_code == "SUPER_ADMIN",
        )
        .first()
    )
    if not user:
        user = (
            db.query(User)
            .filter(User.deleted_at.is_(None), User.is_active.is_(True))
            .first()
        )
    if not user:
        raise HTTPException(status_code=404, detail="No active account available")

    user.last_login_at = datetime.now(timezone.utc)
    log_audit(db, action="USER_QUICK_ENTER", entity_type="user", user=user, entity_id=user.id, request=request, is_demo=user.is_demo)
    db.commit()
    db.refresh(user)
    return TokenResponse(
        access_token=create_access_token(user),
        user=serialize_user(user),
        demo_mode=settings.DEMO_MODE and not settings.is_production,
    )


@router.post("/logout", response_model=MessageResponse)
def logout(request: Request, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    log_audit(db, action="USER_LOGOUT", entity_type="user", user=current_user, entity_id=current_user.id, request=request)
    db.commit()
    return MessageResponse(message="Logged out successfully")


@router.get("/me", response_model=UserSummary)
def get_me(current_user: User = Depends(get_current_user)):
    return serialize_user(current_user)


@router.put("/profile", response_model=UserSummary)
def update_profile(
    payload: ProfileUpdateRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    prev = {"full_name": current_user.full_name, "mobile": current_user.mobile, "preferred_language": current_user.preferred_language}
    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()
    if payload.full_name_ta is not None:
        current_user.full_name_ta = payload.full_name_ta.strip()
    if payload.mobile is not None:
        current_user.mobile = payload.mobile.strip()
    if payload.preferred_language is not None:
        current_user.preferred_language = payload.preferred_language

    log_audit(
        db, action="PROFILE_UPDATED", entity_type="user", user=current_user, entity_id=current_user.id,
        previous_value=prev, new_value=payload.model_dump(exclude_none=True), request=request,
    )
    db.commit()
    db.refresh(current_user)
    return serialize_user(current_user)


@router.post("/change-password", response_model=MessageResponse)
def change_password(
    payload: ChangePasswordRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not verify_password(payload.current_password, current_user.password_hash):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    current_user.password_hash = hash_password(payload.new_password)
    log_audit(db, action="PASSWORD_CHANGED", entity_type="user", user=current_user, entity_id=current_user.id, request=request)
    db.commit()
    return MessageResponse(message="Password updated successfully")


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower(), User.deleted_at.is_(None)).first()
    resp = {"message": "If the email is registered, a password reset link has been prepared."}
    if user and settings.DEMO_MODE and not settings.is_production:
        # Exposed ONLY in development demo mode so testing works without SMTP configured
        resp["dev_reset_token"] = create_reset_token(user)
    return resp


@router.post("/reset-password", response_model=MessageResponse)
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    try:
        decoded = jwt.decode(payload.token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
        if decoded.get("purpose") != "password_reset":
            raise HTTPException(status_code=400, detail="Invalid reset token")
        user_id = decoded.get("sub")
    except JWTError:
        raise HTTPException(status_code=400, detail="Expired or invalid reset token")

    user = db.query(User).filter(User.id == user_id, User.deleted_at.is_(None)).first()
    if not user:
        raise HTTPException(status_code=404, detail="Account not found")

    user.password_hash = hash_password(payload.new_password)
    log_audit(db, action="PASSWORD_RESET", entity_type="user", user=user, entity_id=user.id)
    db.commit()
    return MessageResponse(message="Password reset successfully. You may now sign in.")


@router.post("/demo-switch", response_model=TokenResponse)
def demo_switch_role(
    payload: DemoSwitchRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """STRICTLY disabled in production. Available ONLY in authorized DEMO_MODE development."""
    if not settings.DEMO_MODE or settings.is_production:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Role switching is strictly disabled in production.",
        )
    target = (
        db.query(User)
        .filter(
            User.primary_role_code == payload.target_role_code,
            User.is_demo.is_(True),
            User.is_active.is_(True),
            User.deleted_at.is_(None),
        )
        .first()
    )
    if not target:
        raise HTTPException(status_code=404, detail=f"No active DEMO user for role {payload.target_role_code}")
    log_audit(
        db, action="DEMO_ROLE_SWITCH", entity_type="user", user=current_user,
        entity_id=target.id, new_value={"to_role": target.primary_role_code}, request=request, is_demo=True,
    )
    db.commit()
    return TokenResponse(access_token=create_access_token(target), user=serialize_user(target), demo_mode=True)
