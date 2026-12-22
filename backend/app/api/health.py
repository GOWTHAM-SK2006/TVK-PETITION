from datetime import datetime, timezone
from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db

router = APIRouter(tags=["Health"])


@router.get("/health")
def health_check(db: Session = Depends(get_db)):
    db_status = "connected"
    db_error = None
    try:
        db.execute(text("SELECT 1"))
    except Exception as exc:
        db_status = "error"
        db_error = str(exc)[:300]

    target_host = settings.PGHOST or settings.DB_HOST or settings.host or (
        "sqlite-local" if settings.is_sqlite else "DATABASE_URL"
    )
    payload = {
        "status": "ok" if db_status == "connected" else "degraded",
        "service": settings.APP_NAME,
        "environment": settings.ENVIRONMENT,
        "demo_mode": settings.DEMO_MODE and not settings.is_production,
        "database": db_status,
        "database_dialect": "sqlite" if settings.is_sqlite else "postgresql",
        "database_host": target_host,
        "storage_backend": "supabase" if settings.supabase_storage_configured else "private_local",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    if db_error:
        payload["database_error"] = db_error
    return payload
