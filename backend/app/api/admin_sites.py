from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import Admin, AdminSiteScope, Site
from app.schemas.common import SiteCreateIn, SiteOut
from app.security.deps import get_current_admin, require_permission
from app.services.ids import new_id

router = APIRouter(prefix="/admin/sites", tags=["admin-sites"])


@router.post("", response_model=SiteOut)
def create_site(
    body: SiteCreateIn,
    db: Session = Depends(get_db),
    _admin: Admin = Depends(require_permission("site.create")),
) -> Site:
    if db.query(Site).filter(Site.slug == body.slug).first():
        raise HTTPException(status_code=409, detail="slug taken")
    site = Site(
        id=new_id(),
        slug=body.slug,
        name=body.name,
        description=body.description or "",
        category=body.category,
    )
    db.add(site)
    db.commit()
    db.refresh(site)
    return site


@router.get("", response_model=list[SiteOut])
def list_sites(
    db: Session = Depends(get_db),
    admin: Admin = Depends(get_current_admin),
) -> list[Site]:
    """列表：需具备站点相关读权限之一，并按 scope 过滤。"""
    allowed = {"site.update", "site.create", "order.read", "member.read", "plan.manage"}
    if not (admin.permissions() & allowed):
        raise HTTPException(status_code=403, detail="missing site list permission")
    q = db.query(Site)
    if not admin.is_super_admin:
        ids = [s.site_id for s in db.query(AdminSiteScope).filter(AdminSiteScope.admin_id == admin.id)]
        q = q.filter(Site.id.in_(ids or ["__none__"]))
    return q.order_by(Site.created_at.desc()).all()
