from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    database_url: str = "postgresql+psycopg://arbin:arbin@127.0.0.1:5432/arbin_platform"
    redis_url: str = "redis://127.0.0.1:6379/0"

    staff_session_secret: str = "dev-staff-session-secret-change-me-32b"
    site_session_secret: str = "dev-site-session-secret-change-me-32b"
    access_token_expire_minutes: int = 60 * 24 * 7

    bootstrap_superadmin_email: str = "admin@example.com"
    bootstrap_superadmin_password: str = "change-me-now"

    payment_provider: str = "fake"
    cors_origins: str = "http://localhost:8001,http://localhost:4321,http://localhost:3000"

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()


PLAN_DAYS = {"month": 30, "quarter": 90, "year": 365}