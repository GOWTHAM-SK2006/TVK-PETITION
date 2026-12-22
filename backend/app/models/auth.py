from sqlalchemy import Boolean, Column, DateTime, ForeignKey, String, Text, UniqueConstraint
from sqlalchemy.orm import relationship

from app.core.database import Base
from app.models.base import DemoMixin, GUID, SoftDeleteMixin, TimestampMixin, new_uuid


class Role(Base, TimestampMixin):
    __tablename__ = "roles"

    id = Column(GUID, primary_key=True, default=new_uuid)
    code = Column(String(50), unique=True, nullable=False, index=True)
    name_en = Column(String(100), nullable=False)
    name_ta = Column(String(150), nullable=False)
    description = Column(Text, nullable=True)
    is_system = Column(Boolean, default=True, nullable=False)


class Permission(Base):
    __tablename__ = "permissions"

    id = Column(GUID, primary_key=True, default=new_uuid)
    code = Column(String(100), unique=True, nullable=False, index=True)
    module = Column(String(50), nullable=False)
    description = Column(Text, nullable=True)


class RolePermission(Base):
    __tablename__ = "role_permissions"

    role_id = Column(GUID, ForeignKey("roles.id", ondelete="CASCADE"), primary_key=True)
    permission_id = Column(GUID, ForeignKey("permissions.id", ondelete="CASCADE"), primary_key=True)


class User(Base, TimestampMixin, SoftDeleteMixin, DemoMixin):
    __tablename__ = "users"

    id = Column(GUID, primary_key=True, default=new_uuid)
    auth_user_id = Column(GUID, unique=True, nullable=True)
    username = Column(String(80), unique=True, nullable=False, index=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(Text, nullable=True)
    full_name = Column(String(150), nullable=False)
    full_name_ta = Column(String(200), nullable=True)
    mobile = Column(String(20), nullable=True)
    designation = Column(String(120), nullable=True)
    avatar_url = Column(Text, nullable=True)
    primary_role_code = Column(String(50), ForeignKey("roles.code"), nullable=False, index=True)
    department_id = Column(GUID, ForeignKey("departments.id", ondelete="SET NULL"), nullable=True, index=True)
    district_id = Column(GUID, ForeignKey("districts.id", ondelete="SET NULL"), nullable=True, index=True)
    constituency_id = Column(GUID, ForeignKey("constituencies.id", ondelete="SET NULL"), nullable=True, index=True)
    preferred_language = Column(String(5), default="en", nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    last_login_at = Column(DateTime(timezone=True), nullable=True)

    department = relationship("Department", foreign_keys=[department_id], lazy="joined")
    district = relationship("District", foreign_keys=[district_id], lazy="joined")
    constituency = relationship("Constituency", foreign_keys=[constituency_id], lazy="joined")


class UserRole(Base):
    __tablename__ = "user_roles"
    __table_args__ = (UniqueConstraint("user_id", "role_id", name="uq_user_role"),)

    id = Column(GUID, primary_key=True, default=new_uuid)
    user_id = Column(GUID, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    role_id = Column(GUID, ForeignKey("roles.id", ondelete="CASCADE"), nullable=False)
    department_id = Column(GUID, ForeignKey("departments.id", ondelete="SET NULL"), nullable=True)
    district_id = Column(GUID, ForeignKey("districts.id", ondelete="SET NULL"), nullable=True)
    constituency_id = Column(GUID, ForeignKey("constituencies.id", ondelete="SET NULL"), nullable=True)
    assigned_by = Column(GUID, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)


class MinisterProfile(Base, TimestampMixin, SoftDeleteMixin, DemoMixin):
    __tablename__ = "minister_profiles"

    id = Column(GUID, primary_key=True, default=new_uuid)
    user_id = Column(GUID, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    department_id = Column(GUID, ForeignKey("departments.id", ondelete="SET NULL"), nullable=True)
    designation_en = Column(String(150), nullable=False)
    designation_ta = Column(String(200), nullable=True)
    portfolio_note = Column(Text, nullable=True)
    office_address = Column(Text, nullable=True)
    contact_email = Column(String(255), nullable=True)
    contact_phone = Column(String(25), nullable=True)
    photo_storage_path = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)

    user = relationship("User", foreign_keys=[user_id], lazy="joined")
    department = relationship("Department", foreign_keys=[department_id], lazy="joined")
