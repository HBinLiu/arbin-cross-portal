from datetime import UTC, datetime, timedelta
from typing import Any, Literal

import jwt

from app.config import get_settings

ActorKind = Literal["admin", "site_user", "admin_superadmin"]


def create_access_token(
    *,
    subject: str,
    actor: ActorKind,
    site_id: str | None = None,
    extra: dict[str, Any] | None = None,
) -> str:
    settings = get_settings()
    secret = settings.admin_session_secret if actor.startswith("admin") else settings.site_session_secret
    now = datetime.now(UTC)
    payload: dict[str, Any] = {
        "sub": subject,
        "actor": actor,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(minutes=settings.access_token_expire_minutes)).timestamp()),
    }
    if site_id:
        payload["site_id"] = site_id
    if extra:
        payload.update(extra)
    return jwt.encode(payload, secret, algorithm="HS256")


def decode_token(token: str, *, expect_admin: bool) -> dict[str, Any]:
    settings = get_settings()
    secret = settings.admin_session_secret if expect_admin else settings.site_session_secret
    try:
        return jwt.decode(token, secret, algorithms=["HS256"])
    except jwt.PyJWTError as exc:
        raise ValueError("invalid token") from exc
