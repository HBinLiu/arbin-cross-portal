from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import Site, SiteUser
from app.schemas.common import SiteUserLoginIn, SiteUserRegisterIn, TokenOut
from app.security.passwords import hash_password, verify_password
from app.security.tokens import create_access_token
from app.services.credits import apply_credit_delta
from app.services.ids import new_id

router = APIRouter(prefix="/sites/{site_id}/auth", tags=["site-auth"])

_WELCOME_CREDITS = 50


def _get_site(db: Session, site_id: str) -> Site:
    site = db.get(Site, site_id)
    if not site or site.status != "active":
        raise HTTPException(status_code=404, detail="site not found")
    return site


@router.post("/register", response_model=TokenOut)
def register(site_id: str, body: SiteUserRegisterIn, db: Session = Depends(get_db)) -> TokenOut:
    _get_site(db, site_id)
    email = body.email.lower()
    exists = db.query(SiteUser).filter(SiteUser.site_id == site_id, SiteUser.email == email).first()
    if exists:
        raise HTTPException(status_code=409, detail="email already registered on this site")
    user = SiteUser(
        id=new_id(),
        site_id=site_id,
        email=email,
        password_hash=hash_password(body.password),
        password=body.password,
    )
    db.add(user)
    db.flush()
    apply_credit_delta(
        db,
        site_id=site_id,
        user_id=user.id,
        delta=_WELCOME_CREDITS,
        reason="welcome",
        idempotency_key=f"welcome:{user.id}",
    )
    db.commit()
    token = create_access_token(subject=user.id, actor="site_user", site_id=site_id)
    return TokenOut(access_token=token)


@router.post("/login", response_model=TokenOut)
def login(site_id: str, body: SiteUserLoginIn, db: Session = Depends(get_db)) -> TokenOut:
    _get_site(db, site_id)
    email = body.email.lower()
    user = db.query(SiteUser).filter(SiteUser.site_id == site_id, SiteUser.email == email).first()
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(status_code=401, detail="invalid credentials")
    token = create_access_token(subject=user.id, actor="site_user", site_id=site_id)
    return TokenOut(access_token=token)


@router.post("/admin-enter", response_model=TokenOut)
def admin_enter_site(
    site_id: str,
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> TokenOut:
    """超管进站：admin_superadmin token（非站点会员行）。"""
    from app.models import Admin
    from app.security.tokens import decode_token
    from app.services.rbac_perms import attach_permissions

    if not authorization:
        raise HTTPException(status_code=401, detail="missing bearer token")
    try:
        payload = decode_token(authorization.split(" ", 1)[1], expect_admin=True)
    except (ValueError, IndexError) as exc:
        raise HTTPException(status_code=401, detail="invalid token") from exc

    admin = db.get(Admin, payload.get("sub"))
    if not admin or not admin.is_super_admin:
        raise HTTPException(status_code=403, detail="only super_admin may enter sites")
    attach_permissions(db, admin)
    if "site.enter" not in admin.permissions():
        raise HTTPException(status_code=403, detail="missing site.enter")
    _get_site(db, site_id)
    token = create_access_token(subject=admin.id, actor="admin_superadmin", site_id=site_id)
    return TokenOut(access_token=token)
