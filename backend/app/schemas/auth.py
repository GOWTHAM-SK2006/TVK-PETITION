from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr, Field


class LoginRequest(BaseModel):
    identifier: str = Field(..., min_length=3, description="Username or email")
    password: str = Field(..., min_length=4)


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str = Field(..., min_length=8)


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str = Field(..., min_length=8)


class ProfileUpdateRequest(BaseModel):
    full_name: Optional[str] = None
    full_name_ta: Optional[str] = None
    mobile: Optional[str] = None
    preferred_language: Optional[str] = Field(None, pattern="^(en|ta)$")


class DemoSwitchRequest(BaseModel):
    target_role_code: str


class UserSummary(BaseModel):
    id: str
    username: str
    email: str
    full_name: str
    full_name_ta: Optional[str] = None
    mobile: Optional[str] = None
    designation: Optional[str] = None
    primary_role_code: str
    department_id: Optional[str] = None
    department_name: Optional[str] = None
    district_id: Optional[str] = None
    district_name: Optional[str] = None
    constituency_id: Optional[str] = None
    constituency_name: Optional[str] = None
    preferred_language: str = "en"
    is_active: bool = True
    is_demo: bool = False
    last_login_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserSummary
    demo_mode: bool = False
