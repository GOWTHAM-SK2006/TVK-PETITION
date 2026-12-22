from functools import lru_cache
from typing import List
from urllib.parse import quote_plus
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    APP_NAME: str = "TVK Makkal Sevai API"
    ENVIRONMENT: str = "development"
    DEMO_MODE: bool = False
    ALLOW_QUICK_ENTER: bool = True
    API_PREFIX: str = "/api/v1"

    DATABASE_URL: str = ""

    # Standard libpq / Railway PG* variables (PGDATABASE, PGHOST, PGPASSWORD, PGPORT, PGUSER)
    PGDATABASE: str = ""
    PGHOST: str = ""
    PGPASSWORD: str = ""
    PGPORT: str = ""
    PGUSER: str = ""

    # Standard DB variables (DB_*)
    DB_HOST: str = ""
    DB_PORT: str = ""
    DB_NAME: str = ""
    DB_USER: str = ""
    DB_PASSWORD: str = ""

    # Lowercase fallback variables (database, host, password, PORT, user)
    database: str = ""
    host: str = ""
    user: str = ""
    password: str = ""
    PORT: str = ""

    AUTO_CREATE_TABLES: bool = True
    DB_SSL_REQUIRE: bool = False

    SUPABASE_URL: str = ""
    SUPABASE_ANON_KEY: str = ""
    SUPABASE_SERVICE_ROLE_KEY: str = ""
    SUPABASE_JWT_SECRET: str = ""
    SUPABASE_STORAGE_BUCKET: str = "petition-documents"

    JWT_SECRET_KEY: str = "dev-only-secret-change-in-production-tvk-2026"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480

    LOCAL_STORAGE_DIR: str = "./private_storage"
    CORS_ORIGINS: str = "https://tvk-petition-production.up.railway.app,http://localhost:3000"
    MAX_UPLOAD_SIZE_MB: int = 15

    BOOTSTRAP_ADMIN_EMAIL: str = "admin@tvk.com"
    BOOTSTRAP_ADMIN_PASSWORD: str = "vijayanna@123"

    @property
    def normalized_database_url(self) -> str:
        raw = self.DATABASE_URL.strip()
        if raw:
            if raw.startswith("postgres://"):
                raw = "postgresql+psycopg2://" + raw[len("postgres://"):]
            elif raw.startswith("postgresql://") and not raw.startswith("postgresql+"):
                raw = "postgresql+psycopg2://" + raw[len("postgresql://"):]

            if "://" in raw:
                scheme, rest = raw.split("://", 1)
                if "/" in rest:
                    authority, path = rest.split("/", 1)
                    path = "/" + path
                else:
                    authority, path = rest, ""
                if authority.count("@") > 1:
                    creds, hostport = authority.rsplit("@", 1)
                    if ":" in creds:
                        u, p = creds.split(":", 1)
                        raw = f"{scheme}://{quote_plus(u)}:{quote_plus(p)}@{hostport}{path}"
            return raw

        # Priority: PG* (Railway/libpq standard) -> DB_* -> lowercase host/user/password/database/PORT
        db_host = (self.PGHOST or self.DB_HOST or self.host).strip()
        db_user = (self.PGUSER or self.DB_USER or self.user or "postgres").strip()
        db_pass = self.PGPASSWORD or self.DB_PASSWORD or self.password
        db_name = (self.PGDATABASE or self.DB_NAME or self.database or "postgres").strip()
        db_port = (self.PGPORT or self.DB_PORT).strip()
        if not db_port and self.PORT in {"5432", "6543"}:
            db_port = self.PORT
        if not db_port:
            db_port = "5432"

        if db_host and db_pass:
            return f"postgresql+psycopg2://{quote_plus(db_user)}:{quote_plus(db_pass)}@{db_host}:{db_port}/{db_name}"

        return "sqlite:///./tvk_dev.db"

    @property
    def cors_origin_list(self) -> List[str]:
        origins = []
        for o in self.CORS_ORIGINS.split(","):
            cleaned = o.strip().rstrip("/")
            if cleaned:
                origins.append(cleaned)
                if not cleaned.startswith("http://") and not cleaned.startswith("https://"):
                    origins.append(f"https://{cleaned}")
        return list(dict.fromkeys(origins))

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT.lower() == "production"

    @property
    def supabase_storage_configured(self) -> bool:
        return bool(self.SUPABASE_URL and self.SUPABASE_SERVICE_ROLE_KEY)

    @property
    def is_sqlite(self) -> bool:
        return self.normalized_database_url.startswith("sqlite")

    @property
    def requires_ssl(self) -> bool:
        if self.is_sqlite:
            return False
        lower = self.normalized_database_url.lower()
        return self.DB_SSL_REQUIRE or "supabase.co" in lower or "supabase.com" in lower


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
