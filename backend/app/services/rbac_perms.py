from sqlalchemy.orm import Session

from app.models import Admin, Role, RolePermission
from app.models.permissions import SUPER_ADMIN_ROLE, all_permission_codes


def resolve_permissions(db: Session, admin: Admin) -> set[str]:
    if admin.role == SUPER_ADMIN_ROLE:
        return all_permission_codes()
    role = db.query(Role).filter(Role.code == admin.role, Role.status == "active").first()
    if not role:
        return set()
    rows = db.query(RolePermission).filter(RolePermission.role_code == admin.role).all()
    allowed = all_permission_codes()
    return {r.permission for r in rows if r.permission in allowed}


def attach_permissions(db: Session, admin: Admin) -> Admin:
    admin._resolved_permissions = resolve_permissions(db, admin)  # noqa: SLF001
    return admin
