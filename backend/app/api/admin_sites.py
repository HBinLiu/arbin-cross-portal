from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import Admin, AdminSiteScope, Site, SiteBrand, SiteDomain
from app.schemas.common import (
    SiteBrandIn,
    SiteCloneIn,
    SiteCreateIn,
    SiteDomainIn,
    SiteOut,
)
from app.security.deps import get_current_admin, require_permission
from app.services.ids import new_id
from app.services.site_branding import add_hosts, clone_site, upsert_brand
from app.services.site_host import (
    brand_to_dict,
    normalize_host,
    site_public_dict,
    tool_id_from_slug,
    validate_tool_id,
)

router = APIRouter(prefix="/admin/sites", tags=["admin-sites"])


def _assert_site_scope(db: Session, admin: Admin, site_id: str) -> Site:
    site = db.query(Site).filter(Site.id == site_id).first()
    if not site:
        raise HTTPException(status_code=404, detail="site not found")
    if admin.is_super_admin:
        return site
    ok = (
        db.query(AdminSiteScope)
        .filter(AdminSiteScope.admin_id == admin.id, AdminSiteScope.site_id == site_id)
        .first()
    )
    if not ok:
        raise HTTPException(status_code=403, detail="site out of scope")
    return site


@router.post("", response_model=SiteOut)
def create_site(
    body: SiteCreateIn,
    db: Session = Depends(get_db),
    _admin: Admin = Depends(require_permission("site.create")),
) -> Site:
    if db.query(Site).filter(Site.slug == body.slug).first():
        raise HTTPException(status_code=409, detail="slug taken")
    try:
        if body.tool_id:
            tool_id = validate_tool_id(body.tool_id)
        else:
            derived = tool_id_from_slug(body.slug)
            from app.services.ai_tools import TOOL_IDS

            tool_id = derived if derived in TOOL_IDS else ""
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    site = Site(
        id=new_id(),
        slug=body.slug,
        name=body.name,
        description=body.description or "",
        category=body.category,
        tool_id=tool_id or "",
        allow_credits_without_sub=(
            True if body.allow_credits_without_sub is None else body.allow_credits_without_sub
        ),
    )
    db.add(site)
    db.flush()

    b = body.brand
    upsert_brand(
        db,
        site,
        brand_name=b.brand_name if b and b.brand_name is not None else body.name,
        logo_url=b.logo_url if b else None,
        favicon_url=b.favicon_url if b else None,
        theme=b.theme if b else None,
        copy=b.copy_i18n if b else None,
        locale_default=b.locale_default if b else None,
    )
    if body.hosts:
        try:
            add_hosts(db, site.id, body.hosts)
        except ValueError as exc:
            raise HTTPException(status_code=409, detail=str(exc)) from exc

    db.commit()
    db.refresh(site)
    return site


@router.post("/{site_id}/clone", response_model=SiteOut)
def clone_site_api(
    site_id: str,
    body: SiteCloneIn,
    db: Session = Depends(get_db),
    admin: Admin = Depends(require_permission("site.create")),
) -> Site:
    source = _assert_site_scope(db, admin, site_id)
    overrides = None
    if body.brand:
        overrides = body.brand.model_dump(exclude_none=True, by_alias=True)
    try:
        site = clone_site(
            db,
            source,
            slug=body.slug,
            name=body.name,
            description=body.description,
            hosts=body.hosts,
            brand_overrides=overrides,
        )
        db.commit()
        db.refresh(site)
        return site
    except ValueError as exc:
        db.rollback()
        msg = str(exc)
        code = 409 if "taken" in msg else 400
        raise HTTPException(status_code=code, detail=msg) from exc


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


@router.get("/{site_id}/brand")
def get_brand(
    site_id: str,
    db: Session = Depends(get_db),
    admin: Admin = Depends(require_permission("site.update")),
) -> dict:
    site = _assert_site_scope(db, admin, site_id)
    return site_public_dict(db, site)["brand"]


@router.put("/{site_id}/brand")
def put_brand(
    site_id: str,
    body: SiteBrandIn,
    db: Session = Depends(get_db),
    admin: Admin = Depends(require_permission("site.update")),
) -> dict:
    site = _assert_site_scope(db, admin, site_id)
    upsert_brand(
        db,
        site,
        brand_name=body.brand_name,
        logo_url=body.logo_url,
        favicon_url=body.favicon_url,
        theme=body.theme,
        copy=body.copy_i18n,
        locale_default=body.locale_default,
    )
    db.commit()
    return site_public_dict(db, site)["brand"]


@router.get("/{site_id}/domains")
def list_domains(
    site_id: str,
    db: Session = Depends(get_db),
    admin: Admin = Depends(require_permission("site.update")),
) -> list[dict]:
    _assert_site_scope(db, admin, site_id)
    rows = db.query(SiteDomain).filter(SiteDomain.site_id == site_id).order_by(SiteDomain.host).all()
    return [
        {"id": r.id, "host": r.host, "is_primary": r.is_primary, "site_id": r.site_id} for r in rows
    ]


@router.post("/{site_id}/domains")
def create_domain(
    site_id: str,
    body: SiteDomainIn,
    db: Session = Depends(get_db),
    admin: Admin = Depends(require_permission("site.update")),
) -> dict:
    _assert_site_scope(db, admin, site_id)
    host = normalize_host(body.host)
    if not host:
        raise HTTPException(status_code=400, detail="invalid host")
    try:
        add_hosts(db, site_id, [host], primary=host if body.is_primary else None)
        if body.is_primary:
            for d in db.query(SiteDomain).filter(SiteDomain.site_id == site_id).all():
                d.is_primary = d.host == host
        db.commit()
    except ValueError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    row = db.query(SiteDomain).filter(SiteDomain.host == host).first()
    assert row
    return {"id": row.id, "host": row.host, "is_primary": row.is_primary, "site_id": row.site_id}


@router.delete("/{site_id}/domains/{domain_id}")
def delete_domain(
    site_id: str,
    domain_id: str,
    db: Session = Depends(get_db),
    admin: Admin = Depends(require_permission("site.update")),
) -> dict:
    _assert_site_scope(db, admin, site_id)
    row = (
        db.query(SiteDomain)
        .filter(SiteDomain.id == domain_id, SiteDomain.site_id == site_id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="domain not found")
    db.delete(row)
    db.commit()
    return {"ok": True}
