from sqlalchemy import Boolean, Column, ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import relationship

from app.core.database import Base
from app.models.base import DemoMixin, GUID, SoftDeleteMixin, TimestampMixin, new_uuid


class District(Base, TimestampMixin, SoftDeleteMixin, DemoMixin):
    __tablename__ = "districts"

    id = Column(GUID, primary_key=True, default=new_uuid)
    code = Column(String(30), unique=True, nullable=False)
    state_name = Column(String(100), default="Tamil Nadu", nullable=False)
    name_en = Column(String(120), unique=True, nullable=False)
    name_ta = Column(String(160), nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)


class Taluk(Base, TimestampMixin, SoftDeleteMixin, DemoMixin):
    __tablename__ = "taluks"
    __table_args__ = (UniqueConstraint("district_id", "name_en", name="uq_taluk_district_name"),)

    id = Column(GUID, primary_key=True, default=new_uuid)
    district_id = Column(GUID, ForeignKey("districts.id", ondelete="RESTRICT"), nullable=False, index=True)
    code = Column(String(30), nullable=False)
    name_en = Column(String(120), nullable=False)
    name_ta = Column(String(160), nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)

    district = relationship("District", foreign_keys=[district_id], lazy="joined")


class Constituency(Base, TimestampMixin, SoftDeleteMixin, DemoMixin):
    __tablename__ = "constituencies"

    id = Column(GUID, primary_key=True, default=new_uuid)
    district_id = Column(GUID, ForeignKey("districts.id", ondelete="RESTRICT"), nullable=False, index=True)
    taluk_id = Column(GUID, ForeignKey("taluks.id", ondelete="SET NULL"), nullable=True)
    code = Column(String(30), unique=True, nullable=False)
    constituency_type = Column(String(30), default="ASSEMBLY", nullable=False)
    name_en = Column(String(150), nullable=False)
    name_ta = Column(String(200), nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)

    district = relationship("District", foreign_keys=[district_id], lazy="joined")
    taluk = relationship("Taluk", foreign_keys=[taluk_id], lazy="joined")


class Locality(Base, TimestampMixin, SoftDeleteMixin, DemoMixin):
    __tablename__ = "localities"

    id = Column(GUID, primary_key=True, default=new_uuid)
    constituency_id = Column(GUID, ForeignKey("constituencies.id", ondelete="RESTRICT"), nullable=False, index=True)
    taluk_id = Column(GUID, ForeignKey("taluks.id", ondelete="SET NULL"), nullable=True)
    name_en = Column(String(150), nullable=False)
    name_ta = Column(String(200), nullable=False)
    locality_type = Column(String(30), default="VILLAGE", nullable=False)
    pincode = Column(String(10), nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
