from datetime import date, datetime
from typing import Any, List, Optional
from pydantic import BaseModel, Field


class CitizenIn(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=150)
    mobile: str = Field(..., min_length=8, max_length=20)
    alternate_mobile: Optional[str] = None
    email: Optional[str] = None
    door_number: Optional[str] = None
    street: Optional[str] = None
    village_town: Optional[str] = None
    taluk_id: Optional[str] = None
    taluk_name: Optional[str] = None
    district_id: Optional[str] = None
    constituency_id: Optional[str] = None
    locality_id: Optional[str] = None
    pincode: Optional[str] = None


class PetitionCreate(BaseModel):
    citizen: CitizenIn
    category_id: Optional[str] = None
    department_id: str
    district_id: Optional[str] = None
    taluk_id: Optional[str] = None
    constituency_id: Optional[str] = None
    locality_id: Optional[str] = None
    subject: str = Field(..., min_length=3, max_length=255)
    description: str = Field(..., min_length=5)
    received_date: date
    received_location: Optional[str] = None
    received_by_name: Optional[str] = None
    petition_source: str = "IN_PERSON_OFFICE"
    priority: str = Field("NORMAL", pattern="^(NORMAL|HIGH|URGENT|CRITICAL)$")
    requires_field_verification: bool = True
    save_as_draft: bool = False


class PetitionUpdate(BaseModel):
    citizen: Optional[CitizenIn] = None
    category_id: Optional[str] = None
    department_id: Optional[str] = None
    district_id: Optional[str] = None
    taluk_id: Optional[str] = None
    constituency_id: Optional[str] = None
    locality_id: Optional[str] = None
    subject: Optional[str] = None
    description: Optional[str] = None
    received_date: Optional[date] = None
    received_location: Optional[str] = None
    received_by_name: Optional[str] = None
    petition_source: Optional[str] = None
    priority: Optional[str] = None
    requires_field_verification: Optional[bool] = None


class StatusTransitionRequest(BaseModel):
    to_status: str
    remarks: Optional[str] = None
    rejection_reason: Optional[str] = None
    resolution_summary: Optional[str] = None


class AssignmentCreate(BaseModel):
    petition_id: str
    assigned_to_user_id: str
    due_date: Optional[datetime] = None
    priority: Optional[str] = None
    instructions: Optional[str] = None
    transition_status: Optional[str] = None


class FieldVerificationCreate(BaseModel):
    petition_id: str
    visit_date: date
    location_details: Optional[str] = None
    gps_latitude: Optional[float] = None
    gps_longitude: Optional[float] = None
    findings: str = Field(..., min_length=5)
    citizen_feedback: Optional[str] = None
    recommendation: str = Field(
        "FORWARD_TO_DEPARTMENT",
        pattern="^(FORWARD_TO_DEPARTMENT|REQUEST_MORE_INFO|NOT_GENUINE|ESCALATE|ON_HOLD)$",
    )


class ActionTakenCreate(BaseModel):
    petition_id: str
    action_date: date
    action_summary: str = Field(..., min_length=3, max_length=255)
    action_details: str = Field(..., min_length=5)
    outcome: str = Field(
        "READY_FOR_REVIEW",
        pattern="^(IN_PROGRESS|READY_FOR_REVIEW|ADDITIONAL_INFO_REQUIRED|COMPLETED|REJECTED)$",
    )
    external_reference_no: Optional[str] = None


class ReportReviewRequest(BaseModel):
    decision: str = Field(..., pattern="^(APPROVED|RETURNED)$")
    reviewer_remarks: Optional[str] = None


class RemarkCreate(BaseModel):
    content: str = Field(..., min_length=2)
    remark_type: str = Field("INTERNAL", pattern="^(INTERNAL|OFFICIAL|CORRECTION|ESCALATION|RESOLUTION)$")
    is_visible_to_lower_roles: bool = True


class EscalationCreate(BaseModel):
    petition_id: str
    escalated_to_user_id: Optional[str] = None
    reason: str = Field(..., min_length=5)


class PetitionListItem(BaseModel):
    id: str
    reference_no: str
    citizen_name: str
    citizen_mobile: str
    subject: str
    category_name: Optional[str] = None
    department_id: str
    department_name: Optional[str] = None
    district_name: Optional[str] = None
    constituency_name: Optional[str] = None
    priority: str
    status: str
    received_date: date
    due_date: Optional[datetime] = None
    is_overdue: bool
    assigned_officer_name: Optional[str] = None
    document_count: int = 0
    is_demo: bool = False
    created_at: datetime


class PetitionDetailOut(BaseModel):
    id: str
    reference_no: str
    citizen: dict[str, Any]
    subject: str
    description: str
    category_id: Optional[str] = None
    category_name: Optional[str] = None
    department_id: str
    department_name: Optional[str] = None
    department_type: Optional[str] = None
    district_id: Optional[str] = None
    district_name: Optional[str] = None
    constituency_id: Optional[str] = None
    constituency_name: Optional[str] = None
    received_date: date
    received_location: Optional[str] = None
    received_by_name: Optional[str] = None
    petition_source: str
    priority: str
    status: str
    due_date: Optional[datetime] = None
    sla_days_applied: Optional[int] = None
    is_overdue: bool
    rejection_reason: Optional[str] = None
    resolution_summary: Optional[str] = None
    requires_field_verification: bool
    assignments: dict[str, Optional[dict[str, Any]]]
    assignment_history: List[dict[str, Any]]
    documents: List[dict[str, Any]]
    status_history: List[dict[str, Any]]
    field_verifications: List[dict[str, Any]]
    action_reports: List[dict[str, Any]]
    remarks: List[dict[str, Any]]
    referrals: List[dict[str, Any]]
    escalations: List[dict[str, Any]]
    allowed_next_statuses: List[str]
    is_demo: bool
    created_at: datetime
    updated_at: datetime
