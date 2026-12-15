from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import Admin, AdminSiteScope, Role, Site
from app.models.permissions import SUPER_ADMIN_ROLE
from app.security.deps import require_permission
from app.security.passwords import hash_password
from app.services.ids import new_id

router = APIRouter(prefix="/admin/admins", tags=["admin-admins"])

_VALID_STATUS = {"active", "disabled"}


class AdminOut(BaseModel):
    id: str
    email: str
    password: str
    role: str
    status: str
    site_ids: list[str]


class AdminCreateIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)
    role: str
    site_ids: list[str] = Field(default_factory=list)


class AdminUpdateIn(BaseModel):
    role: str | None = None
    status: str | None = None
    password: str | None = Field(default=None, min_length=6, max_length=128)
    site_ids: list[str] | None = None


def _site_ids_for(db: Session, admin_id: str) -> list[str]:
    rows = db.query(AdminSiteScope).filter(AdminSiteScope.admin_id == admin_id).all()
    return sorted({r.site_id for r in rows})


def _to_out(db: Session, row: Admin) -> AdminOut:
    return AdminOut(
        id=row.id,
        email=row.email,
        password=row.password or "",
        role=row.role,
        status=row.status,
        site_ids=[] if row.role == SUPER_ADMIN_ROLE else _site_ids_for(db, row.id),
    )


def _validate_status(status: str) -> None:
    if status not in _VALID_STATUS:
        raise HTTPException(status_code=400, detail="invalid status")


def _assert_role_assignable(db: Session, role_code: str) -> None:
    role = db.query(Role).filter(Role.code == role_code).first()
    if not role:
        raise HTTPException(status_code=400, detail="role not found")
    if role.status != "active" and role_code != SUPER_ADMIN_ROLE:
        raise HTTPException(status_code=400, detail="role is disabled")


def _assert_sites_exist(db: Session, site_ids: list[str]) -> list[str]:
    uniq = sorted({s.strip() for s in site_ids if s and s.strip()})
    if not uniq:
        return []
    found = {s.id for s in db.query(Site).filter(Site.id.in_(uniq)).all()}
    missing = [s for s in uniq if s not in found]
    if missing:
        raise HTTPException(status_code=400, detail=f"unknown site_ids: {','.join(missing)}")
    return uniq


def _replace_scopes(db: Session, admin_id: str, site_ids: list[str]) -> None:
    db.query(AdminSiteScope).filter(AdminSiteScope.admin_id == admin_id).delete()
    for site_id in site_ids:
        db.add(AdminSiteScope(id=new_id(), admin_id=admin_id, site_id=site_id))


@router.get("", response_model=list[AdminOut])
def list_admins(
    db: Session = Depends(get_db),
    _admin: Admin = Depends(require_permission("admin.manage")),
) -> list[AdminOut]:
    rows = db.query(Admin).order_by(Admin.email.asc()).all()
    return [_to_out(db, r) for r in rows]


@router.post("", response_model=AdminOut)
def create_admin(
    body: AdminCreateIn,
    db: Session = Depends(get_db),
    _actor: Admin = Depends(require_permission("admin.manage")),
) -> AdminOut:
    _assert_role_assignable(db, body.role)
    email = body.email.lower().strip()
    if db.query(Admin).filter(Admin.email == email).first():
        raise HTTPException(status_code=409, detail="email taken")
    site_ids = [] if body.role == SUPER_ADMIN_ROLE else _assert_sites_exist(db, body.site_ids)
    row = Admin(
        id=new_id(),
        email=email,
        password_hash=hash_password(body.password),
        password=body.password,
        role=body.role,
        status="active",
    )
    db.add(row)
    db.flush()
    if site_ids:
        _replace_scopes(db, row.id, site_ids)
    db.commit()
    db.refresh(row)
    return _to_out(db, row)


@router.patch("/{admin_id}", response_model=AdminOut)
def update_admin(
    admin_id: str,
    body: AdminUpdateIn,
    db: Session = Depends(get_db),
    actor: Admin = Depends(require_permission("admin.manage")),
) -> AdminOut:
    row = db.get(Admin, admin_id)
    if not row:
        raise HTTPException(status_code=404, detail="admin not found")
    if row.id == actor.id:
        if body.role is not None and body.role != row.role:
            raise HTTPException(status_code=400, detail="cannot change own role")
        if body.status is not None and body.status != row.status:
            raise HTTPException(status_code=400, detail="cannot change own status")

    if body.role is not None:
        _assert_role_assignable(db, body.role)
        row.role = body.role
    if body.status is not None:
        _validate_status(body.status)
        row.status = body.status
    if body.password is not None:
        row.password_hash = hash_password(body.password)
        row.password = body.password

    effective_role = row.role
    if body.site_ids is not None or body.role is not None:
        if effective_role == SUPER_ADMIN_ROLE:
            _replace_scopes(db, row.id, [])
        elif body.site_ids is not None:
            _replace_scopes(db, row.id, _assert_sites_exist(db, body.site_ids))

    db.commit()
    db.refresh(row)
    return _to_out(db, row)
