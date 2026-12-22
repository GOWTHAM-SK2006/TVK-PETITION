from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    APP_NAME: str = "TVK Makkal Sevai API"
    ENVIRONMENT: str = "development"
    DEMO_MODE: bool = False
    API_PREFIX: str = "/api/v1"

    DATABASE_URL: str = "sqlite:///./tvk_dev.db"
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
    CORS_ORIGINS: str = "http://localhost:3000"
    MAX_UPLOAD_SIZE_MB: int = 15

    BOOTSTRAP_ADMIN_EMAIL: str = "admin@tvkmakkalsevai.local"
    BOOTSTRAP_ADMIN_PASSWORD: str = "ChangeMe@2026!"

    @property
    def normalized_database_url(self) -> str:
        url = self.DATABASE_URL.strip()
        # Railway/Supabase often supply postgres:// which SQLAlchemy 2.x rejects
        if url.startswith("postgres://"):
            return "postgresql+psycopg2://" + url[len("postgres://"):]
        if url.startswith("postgresql://") and not url.startswith("postgresql+"):
            return "postgresql+psycopg2://" + url[len("postgresql://"):]
        return url

    @property
    def cors_origin_list(self) -> List[str]:
        return [o.strip().rstrip("/") for o in self.CORS_ORIGINS.split(",") if o.strip()]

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
