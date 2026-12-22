from datetime import date
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.audit import log_audit
from app.core.database import get_db
from app.core.permissions import ROLE_SUPER_ADMIN, require_roles
from app.core.security import get_current_user
from app.models.auth import User
from app.models.geography import Constituency, District, Locality, Taluk
from app.models.organization import Department, DepartmentReferral
from app.models.petition import Petition, PetitionCategory
from app.schemas.departments import (
    CategoryCreate,
    ConstituencyCreate,
    DepartmentCreate,
    DepartmentUpdate,
    DistrictCreate,
    LocalityCreate,
    ReferralCreate,
    TalukCreate,
)

router = APIRouter(tags=["Departments & Geography"])


# ---------------- DEPARTMENTS ----------------
@router.get("/departments")
def list_departments(
    department_type: Optional[str] = Query(None),
    include_inactive: bool = Query(True),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    q = db.query(Department).filter(Department.deleted_at.is_(None))
    if not include_inactive:
        q = q.filter(Department.is_active.is_(True))
    if department_type:
        q = q.filter(Department.department_type == department_type)

    out = []
    for d in q.order_by(Department.name_en).all():
        total = db.query(func.count(Petition.id)).filter(Petition.department_id == d.id, Petition.deleted_at.is_(None)).scalar() or 0
        resolved = db.query(func.count(Petition.id)).filter(Petition.department_id == d.id, Petition.status == "RESOLVED", Petition.deleted_at.is_(None)).scalar() or 0
        overdue = db.query(func.count(Petition.id)).filter(Petition.department_id == d.id, Petition.is_overdue.is_(True), Petition.deleted_at.is_(None)).scalar() or 0
        pending = max(total - resolved, 0)
        head = db.query(User).filter(User.id == d.head_user_id).first() if d.head_user_id else None
        out.append({
            "id": d.id,
            "code": d.code,
            "name_en": d.name_en,
            "name_ta": d.name_ta,
            "department_type": d.department_type,
            "description": d.description,
            "head_user_id": d.head_user_id,
            "head_name": head.full_name if head else None,
            "contact_email": d.contact_email,
            "contact_phone": d.contact_phone,
            "is_active": d.is_active,
            "is_demo": d.is_demo,
            "stats": {
                "total": total,
                "resolved": resolved,
                "pending": pending,
                "overdue": overdue,
                "resolution_rate": round((resolved / total) * 100, 1) if total else 0.0,
            },
        })
    return out


@router.post("/departments", status_code=201)
def create_department(
    payload: DepartmentCreate,
    request: Request,
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles([ROLE_SUPER_ADMIN])),
):
    if db.query(Department).filter(Department.code == payload.code.upper()).first():
        raise HTTPException(status_code=409, detail="Department code already exists")
    dept = Department(**{**payload.model_dump(), "code": payload.code.upper()})
    db.add(dept)
    db.flush()
    log_audit(db, action="DEPARTMENT_CREATED", entity_type="department", user=admin, entity_id=dept.id, request=request)
    db.commit()
    db.refresh(dept)
    return {"id": dept.id, "code": dept.code, "name_en": dept.name_en}


@router.put("/departments/{dept_id}")
def update_department(
    dept_id: str,
    payload: DepartmentUpdate,
    request: Request,
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles([ROLE_SUPER_ADMIN])),
):
    dept = db.query(Department).filter(Department.id == dept_id, Department.deleted_at.is_(None)).first()
    if not dept:
        raise HTTPException(status_code=404, detail="Department not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(dept, k, v)
    log_audit(db, action="DEPARTMENT_UPDATED", entity_type="department", user=admin, entity_id=dept.id, request=request)
    db.commit()
    return {"id": dept.id, "is_active": dept.is_active}


@router.post("/referrals", status_code=201)
def create_referral(
    payload: ReferralCreate,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    ref = DepartmentReferral(
        petition_id=payload.petition_id,
        from_department_id=payload.from_department_id,
        to_department_id=payload.to_department_id,
        referral_type=payload.referral_type,
        external_authority_name=payload.external_authority_name,
        external_office_address=payload.external_office_address,
        external_letter_ref_no=payload.external_letter_ref_no,
        referred_date=payload.referred_date or date.today(),
        referred_by_user_id=user.id,
        remarks=payload.remarks,
    )
    db.add(ref)
    db.flush()
    log_audit(
        db, action="DEPARTMENT_REFERRAL_CREATED", entity_type="department_referral",
        user=user, entity_id=ref.id, petition_id=ref.petition_id, request=request,
    )
    db.commit()
    return {"id": ref.id, "referral_type": ref.referral_type}


# ---------------- CATEGORIES ----------------
@router.get("/categories")
def list_categories(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    cats = db.query(PetitionCategory).filter(PetitionCategory.is_active.is_(True)).order_by(PetitionCategory.name_en).all()
    return [
        {
            "id": c.id, "code": c.code, "name_en": c.name_en, "name_ta": c.name_ta,
            "default_department_id": c.default_department_id, "default_sla_days": c.default_sla_days,
        }
        for c in cats
    ]


@router.post("/categories", status_code=201)
def create_category(
    payload: CategoryCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles([ROLE_SUPER_ADMIN])),
):
    cat = PetitionCategory(**{**payload.model_dump(), "code": payload.code.upper()})
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return {"id": cat.id, "code": cat.code}


# ---------------- GEOGRAPHY HIERARCHY ----------------
@router.get("/geography/districts")
def list_districts(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    districts = db.query(District).filter(District.deleted_at.is_(None)).order_by(District.name_en).all()
    out = []
    for d in districts:
        total = db.query(func.count(Petition.id)).filter(Petition.district_id == d.id, Petition.deleted_at.is_(None)).scalar() or 0
        resolved = db.query(func.count(Petition.id)).filter(Petition.district_id == d.id, Petition.status == "RESOLVED", Petition.deleted_at.is_(None)).scalar() or 0
        const_count = db.query(func.count(Constituency.id)).filter(Constituency.district_id == d.id, Constituency.deleted_at.is_(None)).scalar() or 0
        out.append({
            "id": d.id, "code": d.code, "state_name": d.state_name,
            "name_en": d.name_en, "name_ta": d.name_ta, "is_active": d.is_active, "is_demo": d.is_demo,
            "constituency_count": const_count, "petition_count": total, "resolved_count": resolved,
        })
    return out


@router.post("/geography/districts", status_code=201)
def create_district(
    payload: DistrictCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles([ROLE_SUPER_ADMIN])),
):
    d = District(**{**payload.model_dump(), "code": payload.code.upper()})
    db.add(d)
    db.commit()
    db.refresh(d)
    return {"id": d.id, "code": d.code}


@router.get("/geography/taluks")
def list_taluks(district_id: Optional[str] = Query(None), db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    q = db.query(Taluk).filter(Taluk.deleted_at.is_(None))
    if district_id:
        q = q.filter(Taluk.district_id == district_id)
    return [{"id": t.id, "district_id": t.district_id, "code": t.code, "name_en": t.name_en, "name_ta": t.name_ta} for t in q.all()]


@router.post("/geography/taluks", status_code=201)
def create_taluk(payload: TalukCreate, db: Session = Depends(get_db), _: User = Depends(require_roles([ROLE_SUPER_ADMIN]))):
    t = Taluk(**payload.model_dump())
    db.add(t)
    db.commit()
    db.refresh(t)
    return {"id": t.id}


@router.get("/geography/constituencies")
def list_constituencies(
    district_id: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    q = db.query(Constituency).filter(Constituency.deleted_at.is_(None))
    if district_id:
        q = q.filter(Constituency.district_id == district_id)
    out = []
    for c in q.order_by(Constituency.name_en).all():
        total = db.query(func.count(Petition.id)).filter(Petition.constituency_id == c.id, Petition.deleted_at.is_(None)).scalar() or 0
        resolved = db.query(func.count(Petition.id)).filter(Petition.constituency_id == c.id, Petition.status == "RESOLVED", Petition.deleted_at.is_(None)).scalar() or 0
        out.append({
            "id": c.id, "code": c.code, "district_id": c.district_id,
            "district_name": c.district.name_en if c.district else None,
            "taluk_id": c.taluk_id, "taluk_name": c.taluk.name_en if c.taluk else None,
            "constituency_type": c.constituency_type,
            "name_en": c.name_en, "name_ta": c.name_ta, "is_active": c.is_active, "is_demo": c.is_demo,
            "petition_count": total, "resolved_count": resolved,
        })
    return out


@router.post("/geography/constituencies", status_code=201)
def create_constituency(
    payload: ConstituencyCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles([ROLE_SUPER_ADMIN])),
):
    c = Constituency(**{**payload.model_dump(), "code": payload.code.upper()})
    db.add(c)
    db.commit()
    db.refresh(c)
    return {"id": c.id, "code": c.code}


@router.get("/geography/localities")
def list_localities(constituency_id: Optional[str] = Query(None), db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    q = db.query(Locality).filter(Locality.deleted_at.is_(None))
    if constituency_id:
        q = q.filter(Locality.constituency_id == constituency_id)
    return [
        {"id": l.id, "constituency_id": l.constituency_id, "name_en": l.name_en, "name_ta": l.name_ta, "locality_type": l.locality_type, "pincode": l.pincode}
        for l in q.all()
    ]


@router.post("/geography/localities", status_code=201)
def create_locality(payload: LocalityCreate, db: Session = Depends(get_db), _: User = Depends(require_roles([ROLE_SUPER_ADMIN]))):
    l = Locality(**payload.model_dump())
    db.add(l)
    db.commit()
    db.refresh(l)
    return {"id": l.id}
