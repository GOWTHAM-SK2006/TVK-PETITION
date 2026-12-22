from sqlalchemy import Boolean, Column, Date, DateTime, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import relationship

from app.core.database import Base
from app.models.base import DemoMixin, GUID, SoftDeleteMixin, TimestampMixin, new_uuid, utc_now


class Department(Base, TimestampMixin, SoftDeleteMixin, DemoMixin):
    __tablename__ = "departments"

    id = Column(GUID, primary_key=True, default=new_uuid)
    code = Column(String(40), unique=True, nullable=False)
    name_en = Column(String(150), unique=True, nullable=False)
    name_ta = Column(String(200), nullable=False)
    department_type = Column(String(40), default="PARTY_COORDINATION", nullable=False)
    description = Column(Text, nullable=True)
    head_user_id = Column(GUID, ForeignKey("users.id", ondelete="SET NULL", use_alter=True, name="fk_dept_head"), nullable=True)
    contact_email = Column(String(255), nullable=True)
    contact_phone = Column(String(25), nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)


class DepartmentReferral(Base, TimestampMixin, DemoMixin):
    __tablename__ = "department_referrals"

    id = Column(GUID, primary_key=True, default=new_uuid)
    petition_id = Column(GUID, ForeignKey("petitions.id", ondelete="CASCADE"), nullable=False, index=True)
    from_department_id = Column(GUID, ForeignKey("departments.id", ondelete="SET NULL"), nullable=True)
    to_department_id = Column(GUID, ForeignKey("departments.id", ondelete="SET NULL"), nullable=True)
    referral_type = Column(String(40), default="EXTERNAL_GOVT_REFERRAL", nullable=False)
    external_authority_name = Column(String(200), nullable=True)
    external_office_address = Column(Text, nullable=True)
    external_letter_ref_no = Column(String(120), nullable=True)
    referred_date = Column(Date, nullable=False)
    referred_by_user_id = Column(GUID, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    response_status = Column(String(40), default="SUBMITTED", nullable=False)
    remarks = Column(Text, nullable=True)

    from_department = relationship("Department", foreign_keys=[from_department_id], lazy="joined")
    to_department = relationship("Department", foreign_keys=[to_department_id], lazy="joined")


class SLAConfiguration(Base, TimestampMixin):
    __tablename__ = "sla_configurations"

    id = Column(GUID, primary_key=True, default=new_uuid)
    name = Column(String(120), nullable=False)
    priority = Column(String(20), nullable=False, index=True)
    category_id = Column(GUID, ForeignKey("petition_categories.id", ondelete="CASCADE"), nullable=True)
    department_id = Column(GUID, ForeignKey("departments.id", ondelete="CASCADE"), nullable=True)
    target_days = Column(Integer, nullable=False)
    warning_hours_before = Column(Integer, default=24, nullable=False)
    escalation_role_code = Column(String(50), ForeignKey("roles.code"), nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)


class SystemSetting(Base):
    __tablename__ = "system_settings"

    key = Column(String(120), primary_key=True)
    value = Column(JSON, nullable=False)
    category = Column(String(60), default="GENERAL", nullable=False)
    description = Column(Text, nullable=True)
    updated_by = Column(GUID, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)
