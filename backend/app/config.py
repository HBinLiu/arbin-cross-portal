from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

_BACKEND_DIR = Path(__file__).resolve().parents[1]
_REPO_ROOT = _BACKEND_DIR.parent


class Settings(BaseSettings):
    # 优先读仓库根 .env（与 scripts/start-*.sh 一致）；backend/.env 可覆盖
    model_config = SettingsConfigDict(
        env_file=(_REPO_ROOT / ".env", _BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    database_url: str = "postgresql+psycopg://arbin:arbin@127.0.0.1:5432/arbin_platform"
    redis_url: str = "redis://127.0.0.1:6379/0"

    admin_session_secret: str = "dev-admin-session-secret-change-me-32b"
    site_session_secret: str = "dev-site-session-secret-change-me-32b"
    access_token_expire_minutes: int = 60 * 24 * 7

    bootstrap_superadmin_email: str = "admin@example.com"
    bootstrap_superadmin_password: str = "change-me-now"

    payment_provider: str = "fake"
    cors_origins: str = "http://localhost:8001,http://localhost:4321,http://localhost:3000"

    # Light AI tools — fake by default (no external calls)
    llm_provider: str = "fake"  # fake | openai
    llm_api_key: str = ""
    llm_base_url: str = "https://api.openai.com/v1"
    llm_model: str = "gpt-4o-mini"

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()


PLAN_DAYS = {"month": 30, "quarter": 90, "year": 365}
