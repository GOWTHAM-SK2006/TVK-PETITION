from typing import Optional
from pydantic import BaseModel, EmailStr, Field


class UserCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=80)
    email: EmailStr
    password: str = Field(..., min_length=8)
    full_name: str = Field(..., min_length=2, max_length=150)
    full_name_ta: Optional[str] = None
    mobile: Optional[str] = None
    designation: Optional[str] = None
    primary_role_code: str
    department_id: Optional[str] = None
    district_id: Optional[str] = None
    constituency_id: Optional[str] = None
    preferred_language: str = "en"
    is_demo: bool = False


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    full_name_ta: Optional[str] = None
    mobile: Optional[str] = None
    designation: Optional[str] = None
    primary_role_code: Optional[str] = None
    department_id: Optional[str] = None
    district_id: Optional[str] = None
    constituency_id: Optional[str] = None
    is_active: Optional[bool] = None
    preferred_language: Optional[str] = None


class MinisterProfileCreate(BaseModel):
    user_id: str
    department_id: Optional[str] = None
    designation_en: str = Field(..., min_length=2, max_length=150)
    designation_ta: Optional[str] = None
    portfolio_note: Optional[str] = None
    office_address: Optional[str] = None
    contact_email: Optional[EmailStr] = None
    contact_phone: Optional[str] = None
    is_demo: bool = False


class MinisterProfileUpdate(BaseModel):
    department_id: Optional[str] = None
    designation_en: Optional[str] = None
    designation_ta: Optional[str] = None
    portfolio_note: Optional[str] = None
    office_address: Optional[str] = None
    contact_email: Optional[EmailStr] = None
    contact_phone: Optional[str] = None
    is_active: Optional[bool] = None
