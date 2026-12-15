from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import Role, RolePermission, Admin
from app.models.permissions import (
    SUPER_ADMIN_NAME,
    SUPER_ADMIN_ROLE,
    all_permission_codes,
    permission_groups,
)
from app.security.deps import require_permission
from app.services.ids import new_id

router = APIRouter(prefix="/admin", tags=["admin-roles"])


class PermissionGroupOut(BaseModel):
    group: str
    permissions: list[dict]


class RoleOut(BaseModel):
    code: str
    name: str
    description: str
    status: str
    is_system: bool
    permissions: list[str]


class RoleCreateIn(BaseModel):
    code: str = Field(min_length=2, max_length=64, pattern=r"^[a-z][a-z0-9_]*$")
    name: str = Field(min_length=1, max_length=128)
    description: str = ""
    permissions: list[str] = Field(default_factory=list)


class RoleUpdateIn(BaseModel):
    name: str | None = None
    description: str | None = None
    status: str | None = None
    permissions: list[str] | None = None


def _normalize_perms(codes: list[str]) -> list[str]:
    allowed = all_permission_codes()
    uniq = sorted({c.strip() for c in codes if c and c.strip()})
    bad = [c for c in uniq if c not in allowed]
    if bad:
        raise HTTPException(status_code=400, detail=f"unknown permissions: {','.join(bad)}")
    return uniq


def _replace_role_perms(db: Session, role_code: str, codes: list[str]) -> None:
    db.query(RolePermission).filter(RolePermission.role_code == role_code).delete()
    for code in codes:
        db.add(RolePermission(id=new_id(), role_code=role_code, permission=code))


def _role_out(db: Session, row: Role) -> RoleOut:
    if row.code == SUPER_ADMIN_ROLE:
        perms = sorted(all_permission_codes())
    else:
        perms = sorted(
            r.permission
            for r in db.query(RolePermission).filter(RolePermission.role_code == row.code).all()
        )
    return RoleOut(
        code=row.code,
        name=SUPER_ADMIN_NAME if row.code == SUPER_ADMIN_ROLE else row.name,
        description=row.description,
        status=row.status,
        is_system=row.is_system or row.code == SUPER_ADMIN_ROLE,
        permissions=perms,
    )


@router.get("/permissions", response_model=list[PermissionGroupOut])
def list_permission_catalog(
    _admin: Admin = Depends(require_permission("admin.manage")),
) -> list[PermissionGroupOut]:
    return [PermissionGroupOut(**g) for g in permission_groups()]


@router.get("/roles", response_model=list[RoleOut])
def list_roles(
    db: Session = Depends(get_db),
    _admin: Admin = Depends(require_permission("admin.manage")),
) -> list[RoleOut]:
    rows = db.query(Role).order_by(Role.is_system.desc(), Role.code.asc()).all()
    return [_role_out(db, r) for r in rows]


@router.post("/roles", response_model=RoleOut)
def create_role(
    body: RoleCreateIn,
    db: Session = Depends(get_db),
    _admin: Admin = Depends(require_permission("admin.manage")),
) -> RoleOut:
    code = body.code.strip()
    if code == SUPER_ADMIN_ROLE:
        raise HTTPException(status_code=400, detail="super_admin is reserved")
    if db.query(Role).filter(Role.code == code).first():
        raise HTTPException(status_code=409, detail="role code taken")
    perms = _normalize_perms(body.permissions)
    row = Role(
        id=new_id(),
        code=code,
        name=body.name.strip(),
        description=body.description or "",
        status="active",
        is_system=False,
    )
    db.add(row)
    db.flush()
    _replace_role_perms(db, code, perms)
    db.commit()
    db.refresh(row)
    return _role_out(db, row)


@router.patch("/roles/{code}", response_model=RoleOut)
def update_role(
    code: str,
    body: RoleUpdateIn,
    db: Session = Depends(get_db),
    _admin: Admin = Depends(require_permission("admin.manage")),
) -> RoleOut:
    row = db.query(Role).filter(Role.code == code).first()
    if not row:
        raise HTTPException(status_code=404, detail="role not found")

    if code == SUPER_ADMIN_ROLE:
        # 超管：名称/权限不可维护；仅允许改说明（可选）
        if body.name is not None and body.name.strip() != SUPER_ADMIN_NAME:
            raise HTTPException(status_code=400, detail="super_admin name is fixed")
        if body.permissions is not None:
            raise HTTPException(status_code=400, detail="super_admin permissions are not editable")
        if body.status is not None and body.status != "active":
            raise HTTPException(status_code=400, detail="super_admin cannot be disabled")
        if body.description is not None:
            row.description = body.description
        db.commit()
        db.refresh(row)
        return _role_out(db, row)

    if body.name is not None:
        row.name = body.name.strip()
    if body.description is not None:
        row.description = body.description
    if body.status is not None:
        if body.status not in {"active", "disabled"}:
            raise HTTPException(status_code=400, detail="invalid status")
        row.status = body.status
    if body.permissions is not None:
        _replace_role_perms(db, code, _normalize_perms(body.permissions))

    db.commit()
    db.refresh(row)
    return _role_out(db, row)
