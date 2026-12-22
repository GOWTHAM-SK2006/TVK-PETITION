from sqlalchemy import BigInteger, Boolean, Column, Date, DateTime, ForeignKey, Integer, JSON, Numeric, String, Text
from sqlalchemy.orm import relationship

from app.core.database import Base
from app.models.base import DemoMixin, GUID, SoftDeleteMixin, TimestampMixin, new_uuid, utc_now


class PetitionRefCounter(Base):
    __tablename__ = "petition_ref_counters"

    year = Column(Integer, primary_key=True)
    last_value = Column(BigInteger, default=0, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)


class PetitionCategory(Base, TimestampMixin, DemoMixin):
    __tablename__ = "petition_categories"

    id = Column(GUID, primary_key=True, default=new_uuid)
    code = Column(String(40), unique=True, nullable=False)
    name_en = Column(String(150), nullable=False)
    name_ta = Column(String(200), nullable=False)
    default_department_id = Column(GUID, ForeignKey("departments.id", ondelete="SET NULL"), nullable=True)
    default_sla_days = Column(Integer, default=15, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)


class Citizen(Base, TimestampMixin, SoftDeleteMixin, DemoMixin):
    __tablename__ = "citizens"

    id = Column(GUID, primary_key=True, default=new_uuid)
    full_name = Column(String(150), nullable=False, index=True)
    mobile = Column(String(20), nullable=False, index=True)
    alternate_mobile = Column(String(20), nullable=True)
    email = Column(String(255), nullable=True)
    door_number = Column(String(60), nullable=True)
    street = Column(String(200), nullable=True)
    village_town = Column(String(150), nullable=True)
    taluk_id = Column(GUID, ForeignKey("taluks.id", ondelete="SET NULL"), nullable=True)
    taluk_name = Column(String(120), nullable=True)
    district_id = Column(GUID, ForeignKey("districts.id", ondelete="SET NULL"), nullable=True, index=True)
    constituency_id = Column(GUID, ForeignKey("constituencies.id", ondelete="SET NULL"), nullable=True, index=True)
    locality_id = Column(GUID, ForeignKey("localities.id", ondelete="SET NULL"), nullable=True)
    pincode = Column(String(10), nullable=True)
    created_by = Column(GUID, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    district = relationship("District", foreign_keys=[district_id], lazy="joined")
    constituency = relationship("Constituency", foreign_keys=[constituency_id], lazy="joined")


class Petition(Base, TimestampMixin, SoftDeleteMixin, DemoMixin):
    __tablename__ = "petitions"

    id = Column(GUID, primary_key=True, default=new_uuid)
    reference_no = Column(String(30), unique=True, nullable=False, index=True)
    citizen_id = Column(GUID, ForeignKey("citizens.id", ondelete="RESTRICT"), nullable=False)
    category_id = Column(GUID, ForeignKey("petition_categories.id", ondelete="SET NULL"), nullable=True, index=True)
    department_id = Column(GUID, ForeignKey("departments.id", ondelete="RESTRICT"), nullable=False, index=True)
    district_id = Column(GUID, ForeignKey("districts.id", ondelete="SET NULL"), nullable=True, index=True)
    taluk_id = Column(GUID, ForeignKey("taluks.id", ondelete="SET NULL"), nullable=True)
    constituency_id = Column(GUID, ForeignKey("constituencies.id", ondelete="SET NULL"), nullable=True, index=True)
    locality_id = Column(GUID, ForeignKey("localities.id", ondelete="SET NULL"), nullable=True)

    subject = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    received_date = Column(Date, nullable=False, index=True)
    received_location = Column(String(200), nullable=True)
    received_by_name = Column(String(150), nullable=True)
    petition_source = Column(String(80), default="IN_PERSON_OFFICE", nullable=False)
    priority = Column(String(20), default="NORMAL", nullable=False, index=True)
    status = Column(String(40), default="DRAFT", nullable=False, index=True)

    due_date = Column(DateTime(timezone=True), nullable=True, index=True)
    sla_days_applied = Column(Integer, nullable=True)
    is_overdue = Column(Boolean, default=False, nullable=False)
    rejection_reason = Column(Text, nullable=True)
    resolution_summary = Column(Text, nullable=True)

    registered_by = Column(GUID, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    current_assignee_id = Column(GUID, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    current_minister_id = Column(GUID, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    current_coordinator_id = Column(GUID, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    current_party_member_id = Column(GUID, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    current_officer_id = Column(GUID, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    requires_field_verification = Column(Boolean, default=True, nullable=False)
    submitted_at = Column(DateTime(timezone=True), nullable=True)
    resolved_at = Column(DateTime(timezone=True), nullable=True)
    closed_at = Column(DateTime(timezone=True), nullable=True)

    citizen = relationship("Citizen", foreign_keys=[citizen_id], lazy="joined")
    category = relationship("PetitionCategory", foreign_keys=[category_id], lazy="joined")
    department = relationship("Department", foreign_keys=[department_id], lazy="joined")
    district = relationship("District", foreign_keys=[district_id], lazy="joined")
    constituency = relationship("Constituency", foreign_keys=[constituency_id], lazy="joined")
    assignee = relationship("User", foreign_keys=[current_assignee_id], lazy="joined")
    minister = relationship("User", foreign_keys=[current_minister_id], lazy="joined")
    coordinator = relationship("User", foreign_keys=[current_coordinator_id], lazy="joined")
    party_member = relationship("User", foreign_keys=[current_party_member_id], lazy="joined")
    officer = relationship("User", foreign_keys=[current_officer_id], lazy="joined")
    registrar = relationship("User", foreign_keys=[registered_by], lazy="joined")


class PetitionDocument(Base, SoftDeleteMixin, DemoMixin):
    __tablename__ = "petition_documents"

    id = Column(GUID, primary_key=True, default=new_uuid)
    petition_id = Column(GUID, ForeignKey("petitions.id", ondelete="CASCADE"), nullable=False, index=True)
    document_type = Column(String(50), nullable=False)
    file_name = Column(String(255), nullable=False)
    storage_bucket = Column(String(100), default="petition-documents", nullable=False)
    storage_path = Column(Text, unique=True, nullable=False)
    mime_type = Column(String(120), nullable=False)
    file_size_bytes = Column(BigInteger, nullable=False)
    checksum_sha256 = Column(String(64), nullable=True)
    description = Column(Text, nullable=True)
    version = Column(Integer, default=1, nullable=False)
    uploaded_by = Column(GUID, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    uploader = relationship("User", foreign_keys=[uploaded_by], lazy="joined")


class PetitionAssignment(Base, TimestampMixin, DemoMixin):
    __tablename__ = "petition_assignments"

    id = Column(GUID, primary_key=True, default=new_uuid)
    petition_id = Column(GUID, ForeignKey("petitions.id", ondelete="CASCADE"), nullable=False, index=True)
    assigned_to_user_id = Column(GUID, ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True)
    assigned_role_code = Column(String(50), ForeignKey("roles.code"), nullable=False)
    assigned_by_user_id = Column(GUID, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    department_id = Column(GUID, ForeignKey("departments.id", ondelete="SET NULL"), nullable=True)
    due_date = Column(DateTime(timezone=True), nullable=True)
    priority = Column(String(20), default="NORMAL", nullable=False)
    instructions = Column(Text, nullable=True)
    assignment_status = Column(String(30), default="ACTIVE", nullable=False)
    assigned_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    completed_at = Column(DateTime(timezone=True), nullable=True)

    assigned_to = relationship("User", foreign_keys=[assigned_to_user_id], lazy="joined")
    assigned_by = relationship("User", foreign_keys=[assigned_by_user_id], lazy="joined")
    petition = relationship("Petition", foreign_keys=[petition_id], lazy="joined")


class PetitionStatusHistory(Base, DemoMixin):
    __tablename__ = "petition_status_history"

    id = Column(GUID, primary_key=True, default=new_uuid)
    petition_id = Column(GUID, ForeignKey("petitions.id", ondelete="CASCADE"), nullable=False, index=True)
    from_status = Column(String(40), nullable=True)
    to_status = Column(String(40), nullable=False)
    changed_by_user_id = Column(GUID, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    remarks = Column(Text, nullable=True)
    metadata_json = Column("metadata", JSON, default=dict, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    changed_by = relationship("User", foreign_keys=[changed_by_user_id], lazy="joined")


class FieldVerificationReport(Base, TimestampMixin, DemoMixin):
    __tablename__ = "field_verification_reports"

    id = Column(GUID, primary_key=True, default=new_uuid)
    petition_id = Column(GUID, ForeignKey("petitions.id", ondelete="CASCADE"), nullable=False, index=True)
    submitted_by_user_id = Column(GUID, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    visit_date = Column(Date, nullable=False)
    location_details = Column(Text, nullable=True)
    gps_latitude = Column(Numeric(10, 7), nullable=True)
    gps_longitude = Column(Numeric(10, 7), nullable=True)
    findings = Column(Text, nullable=False)
    citizen_feedback = Column(Text, nullable=True)
    recommendation = Column(String(40), default="FORWARD_TO_DEPARTMENT", nullable=False)
    verification_status = Column(String(30), default="SUBMITTED", nullable=False)
    reviewed_by_user_id = Column(GUID, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    reviewed_at = Column(DateTime(timezone=True), nullable=True)
    reviewer_remarks = Column(Text, nullable=True)

    submitted_by = relationship("User", foreign_keys=[submitted_by_user_id], lazy="joined")
    petition = relationship("Petition", foreign_keys=[petition_id], lazy="joined")


class ActionTakenReport(Base, TimestampMixin, DemoMixin):
    __tablename__ = "action_taken_reports"

    id = Column(GUID, primary_key=True, default=new_uuid)
    petition_id = Column(GUID, ForeignKey("petitions.id", ondelete="CASCADE"), nullable=False, index=True)
    submitted_by_user_id = Column(GUID, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    department_id = Column(GUID, ForeignKey("departments.id", ondelete="SET NULL"), nullable=True)
    action_date = Column(Date, nullable=False)
    action_summary = Column(String(255), nullable=False)
    action_details = Column(Text, nullable=False)
    outcome = Column(String(40), default="IN_PROGRESS", nullable=False)
    external_reference_no = Column(String(100), nullable=True)
    review_status = Column(String(30), default="PENDING_REVIEW", nullable=False)
    reviewed_by_user_id = Column(GUID, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    reviewed_at = Column(DateTime(timezone=True), nullable=True)
    reviewer_remarks = Column(Text, nullable=True)

    submitted_by = relationship("User", foreign_keys=[submitted_by_user_id], lazy="joined")
    department = relationship("Department", foreign_keys=[department_id], lazy="joined")
    petition = relationship("Petition", foreign_keys=[petition_id], lazy="joined")


class PetitionRemark(Base, DemoMixin):
    __tablename__ = "petition_remarks"

    id = Column(GUID, primary_key=True, default=new_uuid)
    petition_id = Column(GUID, ForeignKey("petitions.id", ondelete="CASCADE"), nullable=False, index=True)
    author_user_id = Column(GUID, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    remark_type = Column(String(30), default="INTERNAL", nullable=False)
    content = Column(Text, nullable=False)
    is_visible_to_lower_roles = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    author = relationship("User", foreign_keys=[author_user_id], lazy="joined")


class Notification(Base, DemoMixin):
    __tablename__ = "notifications"

    id = Column(GUID, primary_key=True, default=new_uuid)
    user_id = Column(GUID, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    petition_id = Column(GUID, ForeignKey("petitions.id", ondelete="SET NULL"), nullable=True)
    notification_type = Column(String(50), nullable=False)
    title_en = Column(String(200), nullable=False)
    title_ta = Column(String(250), nullable=False)
    message_en = Column(Text, nullable=False)
    message_ta = Column(Text, nullable=False)
    is_read = Column(Boolean, default=False, nullable=False)
    read_at = Column(DateTime(timezone=True), nullable=True)
    channel = Column(String(20), default="IN_APP", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)


class Escalation(Base, TimestampMixin, DemoMixin):
    __tablename__ = "escalations"

    id = Column(GUID, primary_key=True, default=new_uuid)
    petition_id = Column(GUID, ForeignKey("petitions.id", ondelete="CASCADE"), nullable=False, index=True)
    sla_config_id = Column(GUID, ForeignKey("sla_configurations.id", ondelete="SET NULL"), nullable=True)
    escalated_by_user_id = Column(GUID, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    escalated_to_user_id = Column(GUID, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    escalation_level = Column(Integer, default=1, nullable=False)
    reason = Column(Text, nullable=False)
    status = Column(String(30), default="OPEN", nullable=False)
    acknowledged_at = Column(DateTime(timezone=True), nullable=True)
    resolved_at = Column(DateTime(timezone=True), nullable=True)

    petition = relationship("Petition", foreign_keys=[petition_id], lazy="joined")


class AuditLog(Base, DemoMixin):
    __tablename__ = "audit_logs"

    id = Column(GUID, primary_key=True, default=new_uuid)
    user_id = Column(GUID, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    actor_email = Column(String(255), nullable=True)
    actor_role = Column(String(50), nullable=True)
    action = Column(String(100), nullable=False, index=True)
    entity_type = Column(String(60), nullable=False)
    entity_id = Column(GUID, nullable=True)
    petition_id = Column(GUID, ForeignKey("petitions.id", ondelete="SET NULL"), nullable=True, index=True)
    previous_value = Column(JSON, nullable=True)
    new_value = Column(JSON, nullable=True)
    ip_address = Column(String(64), nullable=True)
    user_agent = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
