from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import Site, SiteDomain, Staff, StaffSiteScope
from app.schemas.common import DomainBindIn, SiteCreateIn, SiteOut
from app.security.deps import assert_site_scope, get_current_staff, require_permission
from app.services.ids import new_id

router = APIRouter(prefix="/admin/sites", tags=["admin-sites"])


@router.post("", response_model=SiteOut)
def create_site(
    body: SiteCreateIn,
    db: Session = Depends(get_db),
    staff: Staff = Depends(require_permission("site.create")),
) -> Site:
    if db.query(Site).filter(Site.slug == body.slug).first():
        raise HTTPException(status_code=409, detail="slug taken")
    site = Site(id=new_id(), slug=body.slug, name=body.name, app_type=body.app_type)
    db.add(site)
    db.commit()
    db.refresh(site)
    return site


@router.get("", response_model=list[SiteOut])
def list_sites(
    db: Session = Depends(get_db),
    staff: Staff = Depends(get_current_staff),
) -> list[Site]:
    """列表：需具备站点相关读权限之一，并按 scope 过滤。"""
    allowed = {"site.update", "site.create", "order.read", "member.read", "plan.manage"}
    if not (staff.permissions() & allowed):
        raise HTTPException(status_code=403, detail="missing site list permission")
    q = db.query(Site)
    if not staff.is_super_admin:
        ids = [s.site_id for s in db.query(StaffSiteScope).filter(StaffSiteScope.staff_id == staff.id)]
        q = q.filter(Site.id.in_(ids or ["__none__"]))
    return q.order_by(Site.created_at.desc()).all()


@router.post("/{site_id}/domains")
def bind_domain(
    site_id: str,
    body: DomainBindIn,
    db: Session = Depends(get_db),
    staff: Staff = Depends(require_permission("site.domain.manage")),
) -> dict:
    assert_site_scope(db, staff, site_id)
    site = db.get(Site, site_id)
    if not site:
        raise HTTPException(status_code=404, detail="site not found")
    if db.query(SiteDomain).filter(SiteDomain.host == body.host.lower()).first():
        raise HTTPException(status_code=409, detail="host taken")
    domain = SiteDomain(
        id=new_id(),
        site_id=site_id,
        host=body.host.lower(),
        is_primary=body.is_primary,
    )
    db.add(domain)
    db.commit()
    return {"id": domain.id, "host": domain.host, "dns_status": domain.dns_status}
