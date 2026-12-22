from datetime import date
from typing import Optional
from pydantic import BaseModel, Field


class DepartmentCreate(BaseModel):
    code: str = Field(..., min_length=2, max_length=40)
    name_en: str = Field(..., min_length=2, max_length=150)
    name_ta: str = Field(..., min_length=1, max_length=200)
    department_type: str = Field("PARTY_COORDINATION", pattern="^(PARTY_COORDINATION|PUBLIC_GRIEVANCE_DESK|EXTERNAL_GOVT_REFERRAL)$")
    description: Optional[str] = None
    head_user_id: Optional[str] = None
    contact_email: Optional[str] = None
    contact_phone: Optional[str] = None


class DepartmentUpdate(BaseModel):
    name_en: Optional[str] = None
    name_ta: Optional[str] = None
    department_type: Optional[str] = None
    description: Optional[str] = None
    head_user_id: Optional[str] = None
    contact_email: Optional[str] = None
    contact_phone: Optional[str] = None
    is_active: Optional[bool] = None


class ReferralCreate(BaseModel):
    petition_id: str
    from_department_id: Optional[str] = None
    to_department_id: Optional[str] = None
    referral_type: str = Field("EXTERNAL_GOVT_REFERRAL", pattern="^(INTERNAL_HANDOFF|EXTERNAL_GOVT_REFERRAL)$")
    external_authority_name: Optional[str] = None
    external_office_address: Optional[str] = None
    external_letter_ref_no: Optional[str] = None
    referred_date: Optional[date] = None
    remarks: Optional[str] = None


class DistrictCreate(BaseModel):
    code: str
    name_en: str
    name_ta: str
    state_name: str = "Tamil Nadu"


class TalukCreate(BaseModel):
    district_id: str
    code: str
    name_en: str
    name_ta: str


class ConstituencyCreate(BaseModel):
    district_id: str
    taluk_id: Optional[str] = None
    code: str
    constituency_type: str = "ASSEMBLY"
    name_en: str
    name_ta: str


class LocalityCreate(BaseModel):
    constituency_id: str
    taluk_id: Optional[str] = None
    name_en: str
    name_ta: str
    locality_type: str = "VILLAGE"
    pincode: Optional[str] = None


class CategoryCreate(BaseModel):
    code: str
    name_en: str
    name_ta: str
    default_department_id: Optional[str] = None
    default_sla_days: int = Field(15, ge=1, le=365)


class SLAConfigUpdate(BaseModel):
    target_days: int = Field(..., ge=1, le=365)
    warning_hours_before: int = Field(24, ge=0, le=720)
    escalation_role_code: Optional[str] = None
    is_active: Optional[bool] = None
