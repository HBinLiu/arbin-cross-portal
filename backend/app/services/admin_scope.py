from sqlalchemy.orm import Session

from app.models import Admin, AdminSiteScope
from app.security.deps import assert_site_scope


def scoped_site_ids(db: Session, admin: Admin) -> list[str] | None:
    """超管返回 None（不限制）；其它返回授权 site_id 列表（可能为空）。"""
    if admin.is_super_admin:
        return None
    return [
        s.site_id
        for s in db.query(AdminSiteScope).filter(AdminSiteScope.admin_id == admin.id).all()
    ]


def resolve_list_site_filter(
    db: Session,
    admin: Admin,
    site_id: str | None,
) -> list[str] | None:
    """
    返回用于 SQL IN 过滤的 site_id 列表。
    None = 不按站过滤（仅超管且未指定 site_id）。
    空列表 = 无可见站。
    """
    if site_id:
        assert_site_scope(db, admin, site_id)
        return [site_id]
    scopes = scoped_site_ids(db, admin)
    return scopes
