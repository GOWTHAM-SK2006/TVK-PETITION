import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import (
    assignments,
    auth,
    dashboard,
    departments,
    documents,
    health,
    notifications,
    petitions,
    reports,
    users,
    verification,
)
from app.core.config import settings
from app.core.database import Base, SessionLocal, engine
from app.middleware.security_headers import SecurityHeadersMiddleware
from app.services.seed_service import seed_database

logger = logging.getLogger("tvk.startup")


@asynccontextmanager
async def lifespan(_: FastAPI):
    # Use SQL migrations on Supabase PostgreSQL (set AUTO_CREATE_TABLES=false).
    # Kept true by default for zero-config SQLite local development.
    if settings.AUTO_CREATE_TABLES:
        Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    except Exception as exc:
        logger.warning("Startup seed skipped or deferred: %s", exc)
        db.rollback()
    finally:
        db.close()
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description=(
        "TVK Makkal Sevai — Enterprise Petition & Grievance Management API. "
        "Staff-only registration of physical citizen petitions with strict server-enforced RBAC, "
        "private Supabase Storage, immutable audit logging, and bilingual (EN/TA) workflows."
    ),
    docs_url="/api/docs" if not settings.is_production else None,
    redoc_url="/api/redoc" if not settings.is_production else None,
    lifespan=lifespan,
)

app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Request-ID"],
)

prefix = settings.API_PREFIX
for r in [
    health.router,
    auth.router,
    users.router,
    departments.router,
    petitions.router,
    assignments.router,
    verification.router,
    documents.router,
    notifications.router,
    dashboard.router,
    reports.router,
]:
    app.include_router(r, prefix=prefix)


@app.get("/")
def root():
    return {
        "service": settings.APP_NAME,
        "docs": "/api/docs" if not settings.is_production else "disabled",
        "health": f"{prefix}/health",
    }
