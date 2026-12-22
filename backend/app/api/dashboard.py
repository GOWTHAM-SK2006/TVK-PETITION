from collections import defaultdict
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.permissions import apply_petition_scope
from app.core.security import get_current_user
from app.models.auth import User
from app.models.petition import Petition
from app.services.workflow_service import refresh_overdue_flags

router = APIRouter(prefix="/dashboard", tags=["Dashboard Analytics"])


@router.get("/summary")
def get_dashboard_summary(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Fully dynamic, DB-backed KPIs and chart datasets scoped to the authenticated user's role."""
    refresh_overdue_flags(db)
    db.commit()

    petitions = apply_petition_scope(
        db.query(Petition).filter(Petition.deleted_at.is_(None)),
        current_user,
    ).all()

    total = len(petitions)
    received = sum(1 for p in petitions if p.status in {"RECEIVED", "UNDER_REVIEW"})
    assigned_member = sum(1 for p in petitions if p.status in {"ASSIGNED_TO_PARTY_MEMBER", "FIELD_VERIFICATION"})
    forwarded_dept = sum(1 for p in petitions if p.status == "FORWARDED_TO_DEPARTMENT")
    in_progress = sum(1 for p in petitions if p.status in {"IN_PROGRESS", "ACTION_TAKEN", "RESOLUTION_REVIEW"})
    resolved = sum(1 for p in petitions if p.status == "RESOLVED")
    rejected = sum(1 for p in petitions if p.status == "REJECTED")
    overdue = sum(1 for p in petitions if p.is_overdue)
    pending_depts = sum(1 for p in petitions if p.status in {"FORWARDED_TO_DEPARTMENT", "IN_PROGRESS", "ACTION_TAKEN", "RESOLUTION_REVIEW"})
    resolution_rate = round((resolved / total) * 100, 1) if total else 0.0

    # Department workflow & scorecard
    dept_buckets: dict[str, dict] = defaultdict(lambda: {
        "department": "", "received": 0, "verification": 0, "in_progress": 0,
        "resolved": 0, "pending": 0, "overdue": 0, "total": 0,
    })
    for p in petitions:
        dname = p.department.name_en if p.department else "Unassigned"
        b = dept_buckets[dname]
        b["department"] = dname
        b["total"] += 1
        if p.status in {"DRAFT", "RECEIVED", "UNDER_REVIEW", "RETURNED_FOR_CORRECTION"}:
            b["received"] += 1
        elif p.status in {"ASSIGNED_TO_PARTY_MEMBER", "FIELD_VERIFICATION"}:
            b["verification"] += 1
        elif p.status in {"FORWARDED_TO_DEPARTMENT", "IN_PROGRESS", "ACTION_TAKEN", "RESOLUTION_REVIEW"}:
            b["in_progress"] += 1
        elif p.status == "RESOLVED":
            b["resolved"] += 1
        if p.status not in {"RESOLVED", "REJECTED"}:
            b["pending"] += 1
        if p.is_overdue:
            b["overdue"] += 1

    dept_scorecard = []
    for _, b in sorted(dept_buckets.items(), key=lambda kv: kv[1]["total"], reverse=True):
        rate = round((b["resolved"] / b["total"]) * 100, 1) if b["total"] else 0.0
        dept_scorecard.append({**b, "resolution_rate": rate})

    # Category donut
    cat_counts: dict[str, int] = defaultdict(int)
    for p in petitions:
        cat_counts[p.category.name_en if p.category else "Uncategorized"] += 1
    by_category = [{"name": k, "value": v} for k, v in sorted(cat_counts.items(), key=lambda x: -x[1])]

    # District distribution
    dist_counts: dict[str, dict] = defaultdict(lambda: {"district": "", "total": 0, "resolved": 0, "pending": 0})
    for p in petitions:
        dn = p.district.name_en if p.district else "Unspecified"
        dist_counts[dn]["district"] = dn
        dist_counts[dn]["total"] += 1
        if p.status == "RESOLVED":
            dist_counts[dn]["resolved"] += 1
        elif p.status != "REJECTED":
            dist_counts[dn]["pending"] += 1
    by_district = sorted(dist_counts.values(), key=lambda x: -x["total"])

    # Monthly trend
    month_buckets: dict[str, dict] = defaultdict(lambda: {"month": "", "received": 0, "resolved": 0})
    for p in petitions:
        key = p.received_date.strftime("%Y-%m") if p.received_date else "Unknown"
        month_buckets[key]["month"] = key
        month_buckets[key]["received"] += 1
        if p.status == "RESOLVED":
            month_buckets[key]["resolved"] += 1
    monthly_trends = sorted(month_buckets.values(), key=lambda x: x["month"])

    # Overdue escalations
    overdue_items = [
        {
            "id": p.id,
            "reference_no": p.reference_no,
            "subject": p.subject,
            "department_name": p.department.name_en if p.department else None,
            "district_name": p.district.name_en if p.district else None,
            "priority": p.priority,
            "status": p.status,
            "due_date": p.due_date.isoformat() if p.due_date else None,
        }
        for p in sorted([x for x in petitions if x.is_overdue], key=lambda x: x.due_date or x.created_at)[:10]
    ]

    recent_petitions = [
        {
            "id": p.id,
            "reference_no": p.reference_no,
            "citizen_name": p.citizen.full_name if p.citizen else "",
            "subject": p.subject,
            "department_name": p.department.name_en if p.department else None,
            "priority": p.priority,
            "status": p.status,
            "received_date": p.received_date.isoformat() if p.received_date else None,
            "is_overdue": p.is_overdue,
        }
        for p in sorted(petitions, key=lambda x: x.created_at, reverse=True)[:8]
    ]

    return {
        "role": current_user.primary_role_code,
        "kpis": {
            "total": total,
            "received": received,
            "assigned_to_party_member": assigned_member,
            "forwarded_to_department": forwarded_dept,
            "in_progress": in_progress,
            "resolved": resolved,
            "rejected": rejected,
            "overdue": overdue,
            "pending_with_departments": pending_depts,
            "resolution_rate": resolution_rate,
        },
        "charts": {
            "department_workflow": dept_scorecard,
            "by_category": by_category,
            "monthly_trends": monthly_trends,
            "by_district": by_district,
            "department_scorecard": dept_scorecard,
        },
        "overdue_escalations": overdue_items,
        "recent_petitions": recent_petitions,
    }
