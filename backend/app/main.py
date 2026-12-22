import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import OperationalError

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

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("tvk.startup")

DB_STARTUP_ERROR: str | None = None


@asynccontextmanager
async def lifespan(_: FastAPI):
    global DB_STARTUP_ERROR
    logger.info("Connecting database dialect=%s", "sqlite" if settings.is_sqlite else "postgresql")
    try:
        if settings.AUTO_CREATE_TABLES:
            Base.metadata.create_all(bind=engine)
        db = SessionLocal()
        try:
            seed_database(db)
        finally:
            db.close()
        DB_STARTUP_ERROR = None
        logger.info("Database ready and bootstrap seed verified.")
    except Exception as exc:
        # Keep API server alive so /api/v1/health reports the exact DB error instead of Nginx 502!
        DB_STARTUP_ERROR = str(exc)
        logger.error("DATABASE STARTUP FAILED: %s", exc)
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


@app.exception_handler(OperationalError)
async def db_operational_error_handler(_: Request, exc: OperationalError):
    logger.error("Database operational error: %s", exc)
    return JSONResponse(
        status_code=503,
        content={
            "detail": (
                "Database connection failed. Check PGHOST / PGUSER / PGPASSWORD / PGDATABASE / PGPORT "
                "(on Railway, use Supabase Session Pooler host on port 5432 if db.*.supabase.co is unreachable)."
            ),
            "error": str(exc.orig if hasattr(exc, "orig") else exc)[:250],
        },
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
