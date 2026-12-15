from fastapi import Depends, Header, HTTPException, status
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import Staff, StaffSiteScope, SiteUser
from app.security.tokens import decode_token


def _bearer(authorization: str | None) -> str:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="missing bearer token")
    return authorization.split(" ", 1)[1].strip()


def get_current_staff(
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> Staff:
    token = _bearer(authorization)
    try:
        payload = decode_token(token, expect_staff=True)
    except ValueError as exc:
        raise HTTPException(status_code=401, detail="invalid token") from exc
    if payload.get("actor") not in {"staff", "staff_superadmin"}:
        raise HTTPException(status_code=401, detail="not a staff token")
    staff = db.get(Staff, payload["sub"])
    if not staff or staff.status != "active":
        raise HTTPException(status_code=401, detail="staff not found")
    return staff


def require_permission(code: str):
    def _inner(staff: Staff = Depends(get_current_staff)) -> Staff:
        if code not in staff.permissions():
            raise HTTPException(status_code=403, detail=f"missing permission: {code}")
        return staff

    return _inner


def assert_site_scope(db: Session, staff: Staff, site_id: str) -> None:
    if staff.is_super_admin:
        return
    scoped = (
        db.query(StaffSiteScope)
        .filter(StaffSiteScope.staff_id == staff.id, StaffSiteScope.site_id == site_id)
        .first()
    )
    if not scoped:
        raise HTTPException(status_code=403, detail="site out of scope")


def get_current_site_user(
    authorization: str | None = Header(default=None),
    x_site_id: str | None = Header(default=None, alias="X-Site-Id"),
    db: Session = Depends(get_db),
) -> SiteUser:
    token = _bearer(authorization)
    try:
        payload = decode_token(token, expect_staff=False)
    except ValueError:
        # Superadmin site-enter uses staff secret but actor staff_superadmin — handled separately if needed
        try:
            payload = decode_token(token, expect_staff=True)
        except ValueError as exc:
            raise HTTPException(status_code=401, detail="invalid token") from exc
        if payload.get("actor") != "staff_superadmin":
            raise HTTPException(status_code=401, detail="invalid token")
        raise HTTPException(
            status_code=403,
            detail="superadmin site session cannot act as site member for commerce",
        )

    if payload.get("actor") != "site_user":
        raise HTTPException(status_code=401, detail="not a site user token")
    site_id = payload.get("site_id")
    if not site_id:
        raise HTTPException(status_code=401, detail="token missing site_id")
    if x_site_id and x_site_id != site_id:
        raise HTTPException(status_code=403, detail="site header mismatch")
    user = db.get(SiteUser, payload["sub"])
    if not user or user.site_id != site_id or user.status != "active":
        raise HTTPException(status_code=401, detail="user not found")
    return user