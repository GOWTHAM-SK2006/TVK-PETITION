from collections import defaultdict
from datetime import date
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import Response
from sqlalchemy import desc
from sqlalchemy.orm import Session

from app.core.audit import log_audit
from app.core.database import get_db
from app.core.permissions import ROLE_DISTRICT_COORDINATOR, ROLE_MINISTER, ROLE_SUPER_ADMIN, apply_petition_scope, require_roles
from app.core.security import get_current_user
from app.models.auth import User
from app.models.organization import SLAConfiguration, SystemSetting
from app.models.petition import AuditLog, Escalation, Petition
from app.schemas.departments import SLAConfigUpdate
from app.schemas.petitions import EscalationCreate
from app.services.export_service import generate_csv_bytes, generate_excel_bytes, generate_pdf_bytes
from app.services.seed_service import clear_demo_dataset, seed_demo_dataset
from app.services.workflow_service import create_notification

router = APIRouter(tags=["Reports, SLA & Audit"])


def _build_report_rows(db: Session, user: User, report_type: str, date_from: Optional[date], date_to: Optional[date], department_id: Optional[str]):
    q = apply_petition_scope(db.query(Petition).filter(Petition.deleted_at.is_(None)), user)
    if date_from:
        q = q.filter(Petition.received_date >= date_from)
    if date_to:
        q = q.filter(Petition.received_date <= date_to)
    if department_id:
        q = q.filter(Petition.department_id == department_id)
    petitions = q.order_by(desc(Petition.received_date)).all()

    if report_type == "department":
        buckets: dict[str, list] = defaultdict(list)
        for p in petitions:
            buckets[p.department.name_en if p.department else "Unassigned"].append(p)
        headers = ["Department", "Total", "Resolved", "Pending", "Overdue", "Resolution %"]
        rows = []
        for name, items in sorted(buckets.items()):
            res = sum(1 for x in items if x.status == "RESOLVED")
            ovd = sum(1 for x in items if x.is_overdue)
            pct = round((res / len(items)) * 100, 1) if items else 0
            rows.append([name, len(items), res, len(items) - res, ovd, f"{pct}%"])
        return headers, rows

    if report_type == "district":
        buckets = defaultdict(list)
        for p in petitions:
            buckets[p.district.name_en if p.district else "Unspecified"].append(p)
        headers = ["District", "Total", "Resolved", "Pending", "Overdue", "Resolution %"]
        rows = []
        for name, items in sorted(buckets.items()):
            res = sum(1 for x in items if x.status == "RESOLVED")
            ovd = sum(1 for x in items if x.is_overdue)
            pct = round((res / len(items)) * 100, 1) if items else 0
            rows.append([name, len(items), res, len(items) - res, ovd, f"{pct}%"])
        return headers, rows

    if report_type == "category":
        buckets = defaultdict(list)
        for p in petitions:
            buckets[p.category.name_en if p.category else "Uncategorized"].append(p)
        headers = ["Category", "Total", "Resolved", "Pending", "Overdue"]
        rows = [
            [k, len(v), sum(1 for x in v if x.status == "RESOLVED"), sum(1 for x in v if x.status not in {"RESOLVED", "REJECTED"}), sum(1 for x in v if x.is_overdue)]
            for k, v in sorted(buckets.items())
        ]
        return headers, rows

    if report_type == "overdue":
        petitions = [p for p in petitions if p.is_overdue]
    elif report_type == "resolved":
        petitions = [p for p in petitions if p.status == "RESOLVED"]
    elif report_type == "pending":
        petitions = [p for p in petitions if p.status not in {"RESOLVED", "REJECTED"}]

    headers = ["Reference ID", "Citizen", "Subject", "Department", "District", "Priority", "Status", "Received", "Due Date", "Overdue"]
    rows = [
        [
            p.reference_no,
            p.citizen.full_name if p.citizen else "",
            p.subject,
            p.department.name_en if p.department else "",
            p.district.name_en if p.district else "",
            p.priority,
            p.status,
            p.received_date.isoformat() if p.received_date else "",
            p.due_date.strftime("%Y-%m-%d") if p.due_date else "",
            "Yes" if p.is_overdue else "No",
        ]
        for p in petitions
    ]
    return headers, rows


@router.get("/reports/generate")
def generate_report(
    report_type: str = Query("total"),
    format: str = Query("json", pattern="^(json|csv|xlsx|pdf)$"),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    department_id: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles([ROLE_SUPER_ADMIN, ROLE_MINISTER, ROLE_DISTRICT_COORDINATOR])),
):
    headers, rows = _build_report_rows(db, current_user, report_type, date_from, date_to, department_id)
    title = f"{report_type.title()} Petition Report"
    if format == "csv":
        return Response(
            content=generate_csv_bytes(headers, rows),
            media_type="text/csv; charset=utf-8",
            headers={"Content-Disposition": f"attachment; filename=tvk_{report_type}_report.csv"},
        )
    if format == "xlsx":
        return Response(
            content=generate_excel_bytes(title, headers, rows),
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": f"attachment; filename=tvk_{report_type}_report.xlsx"},
        )
    if format == "pdf":
        return Response(
            content=generate_pdf_bytes(title, headers, rows),
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename=tvk_{report_type}_report.pdf"},
        )
    return {"title": title, "headers": headers, "rows": rows, "total_rows": len(rows)}


# ---------------- SLA & ESCALATIONS ----------------
@router.get("/sla/configurations")
def list_sla_configs(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    configs = db.query(SLAConfiguration).order_by(SLAConfiguration.priority).all()
    return [
        {
            "id": c.id, "name": c.name, "priority": c.priority,
            "target_days": c.target_days, "warning_hours_before": c.warning_hours_before,
            "escalation_role_code": c.escalation_role_code, "is_active": c.is_active,
        }
        for c in configs
    ]


@router.put("/sla/configurations/{config_id}")
def update_sla_config(
    config_id: str,
    payload: SLAConfigUpdate,
    request: Request,
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles([ROLE_SUPER_ADMIN])),
):
    cfg = db.query(SLAConfiguration).filter(SLAConfiguration.id == config_id).first()
    if not cfg:
        raise HTTPException(status_code=404, detail="SLA configuration not found")
    prev = {"target_days": cfg.target_days}
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(cfg, k, v)
    log_audit(db, action="SLA_CONFIG_UPDATED", entity_type="sla_configuration", user=admin, entity_id=cfg.id, previous_value=prev, new_value=payload.model_dump(exclude_unset=True), request=request)
    db.commit()
    return {"id": cfg.id, "target_days": cfg.target_days}


@router.post("/escalations", status_code=201)
def create_escalation(
    payload: EscalationCreate,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles([ROLE_SUPER_ADMIN, ROLE_MINISTER, ROLE_DISTRICT_COORDINATOR])),
):
    p = db.query(Petition).filter(Petition.id == payload.petition_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Petition not found")
    esc = Escalation(
        petition_id=p.id,
        escalated_by_user_id=user.id,
        escalated_to_user_id=payload.escalated_to_user_id,
        escalation_level=1,
        reason=payload.reason.strip(),
        status="OPEN",
        is_demo=p.is_demo,
    )
    db.add(esc)
    db.flush()
    if payload.escalated_to_user_id:
        create_notification(
            db, user_id=payload.escalated_to_user_id, petition_id=p.id, notification_type="ESCALATION",
            title_en=f"Escalated: {p.reference_no}", title_ta=f"உயர்மட்டப் பரிந்துரை: {p.reference_no}",
            message_en=payload.reason, message_ta=payload.reason, is_demo=p.is_demo,
        )
    log_audit(db, action="PETITION_ESCALATED", entity_type="escalation", user=user, entity_id=esc.id, petition_id=p.id, request=request)
    db.commit()
    return {"id": esc.id, "status": esc.status}


# ---------------- AUDIT LOGS (READ-ONLY) ----------------
@router.get("/audit-logs")
def list_audit_logs(
    action: Optional[str] = Query(None),
    petition_id: Optional[str] = Query(None),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    _: User = Depends(require_roles([ROLE_SUPER_ADMIN])),
):
    q = db.query(AuditLog)
    if action:
        q = q.filter(AuditLog.action.ilike(f"%{action}%"))
    if petition_id:
        q = q.filter(AuditLog.petition_id == petition_id)
    logs = q.order_by(desc(AuditLog.created_at)).limit(limit).all()
    return [
        {
            "id": l.id,
            "actor_email": l.actor_email,
            "actor_role": l.actor_role,
            "action": l.action,
            "entity_type": l.entity_type,
            "entity_id": l.entity_id,
            "petition_id": l.petition_id,
            "previous_value": l.previous_value,
            "new_value": l.new_value,
            "ip_address": l.ip_address,
            "is_demo": l.is_demo,
            "created_at": l.created_at.isoformat(),
        }
        for l in logs
    ]


# ---------------- SYSTEM SETTINGS ----------------
@router.get("/settings")
def list_settings(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    rows = db.query(SystemSetting).order_by(SystemSetting.category, SystemSetting.key).all()
    return [{"key": r.key, "value": r.value, "category": r.category, "description": r.description} for r in rows]


@router.put("/settings/{key}")
def update_setting(
    key: str,
    body: dict,
    request: Request,
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles([ROLE_SUPER_ADMIN])),
):
    row = db.query(SystemSetting).filter(SystemSetting.key == key).first()
    if not row:
        raise HTTPException(status_code=404, detail="Setting not found")
    prev = row.value
    row.value = body.get("value")
    row.updated_by = admin.id
    log_audit(db, action="SYSTEM_SETTING_UPDATED", entity_type="system_setting", user=admin, previous_value={"value": prev}, new_value={"value": row.value}, request=request)
    db.commit()
    return {"key": row.key, "value": row.value}


# ---------------- DEMO DATA MANAGEMENT (SUPER ADMIN ONLY) ----------------
@router.post("/admin/seed-demo")
def trigger_seed_demo(
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles([ROLE_SUPER_ADMIN])),
):
    """Imports clearly labeled [DEMO] sample data for testing/preview."""
    return seed_demo_dataset(db, actor=admin)


@router.delete("/admin/clear-demo")
def trigger_clear_demo(
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles([ROLE_SUPER_ADMIN])),
):
    """Deletes ONLY is_demo=True records, leaving real operational data untouched."""
    return clear_demo_dataset(db, actor=admin)
