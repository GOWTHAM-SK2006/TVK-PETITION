from functools import lru_cache
from typing import List
from urllib.parse import quote_plus
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    APP_NAME: str = "TVK Makkal Sevai API"
    ENVIRONMENT: str = "development"
    DEMO_MODE: bool = False
    API_PREFIX: str = "/api/v1"

    DATABASE_URL: str = ""
    # Optional discrete DB vars (auto-URL-encoded when DATABASE_URL is empty)
    # NOTE: Never set Railway's HTTP `PORT` to 5432; use `DB_PORT` instead.
    DB_HOST: str = ""
    DB_PORT: str = "5432"
    DB_NAME: str = "postgres"
    DB_USER: str = "postgres"
    DB_PASSWORD: str = ""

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

    BOOTSTRAP_ADMIN_EMAIL: str = "admin@tvkmakkalsevai.local"
    BOOTSTRAP_ADMIN_PASSWORD: str = "ChangeMe@2026!"

    @property
    def normalized_database_url(self) -> str:
        raw = self.DATABASE_URL.strip()
        if raw:
            # Normalize scheme for SQLAlchemy 2.x
            if raw.startswith("postgres://"):
                raw = "postgresql+psycopg2://" + raw[len("postgres://"):]
            elif raw.startswith("postgresql://") and not raw.startswith("postgresql+"):
                raw = "postgresql+psycopg2://" + raw[len("postgresql://"):]

            # Gracefully URL-encode unescaped '@' inside password if user pasted raw password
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
                        user, pwd = creds.split(":", 1)
                        raw = f"{scheme}://{quote_plus(user)}:{quote_plus(pwd)}@{hostport}{path}"
            return raw

        if self.DB_HOST and self.DB_PASSWORD:
            user = quote_plus(self.DB_USER)
            pwd = quote_plus(self.DB_PASSWORD)
            return f"postgresql+psycopg2://{user}:{pwd}@{self.DB_HOST}:{self.DB_PORT}/{self.DB_NAME}"

        return "sqlite:///./tvk_dev.db"

    @property
    def cors_origin_list(self) -> List[str]:
        origins = []
        for o in self.CORS_ORIGINS.split(","):
            cleaned = o.strip().rstrip("/")
            if cleaned:
                origins.append(cleaned)
                # Ensure https:// prefix if user passed bare RAILWAY_PUBLIC_DOMAIN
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
