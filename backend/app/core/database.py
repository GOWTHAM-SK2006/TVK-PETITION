from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from app.core.config import settings

db_url = settings.normalized_database_url
connect_args: dict = {}
engine_kwargs: dict = {"pool_pre_ping": True, "future": True}

if settings.is_sqlite:
    connect_args["check_same_thread"] = False
else:
    connect_args["connect_timeout"] = 8
    if settings.requires_ssl and "sslmode=" not in db_url:
        connect_args["sslmode"] = "require"
    # Compatible with Supabase Session Pooler (5432) and Transaction Pooler (6543)
    engine_kwargs.update({
        "pool_size": 5,
        "max_overflow": 10,
        "pool_recycle": 300,
    })

engine = create_engine(db_url, connect_args=connect_args, **engine_kwargs)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, future=True)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
