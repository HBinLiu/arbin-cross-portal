from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import Site
from app.services.site_host import resolve_site_by_host, site_public_dict

router = APIRouter(prefix="/sites", tags=["sites-public"])


@router.get("/resolve")
def site_resolve(host: str = Query(..., min_length=1), db: Session = Depends(get_db)) -> dict:
    site, err = resolve_site_by_host(db, host)
    if err == "not_found" or site is None:
        raise HTTPException(status_code=404, detail="site not found")
    if err == "disabled":
        raise HTTPException(status_code=403, detail="site disabled")
    return site_public_dict(db, site)


@router.get("/slug/{slug}")
def site_by_slug(slug: str, db: Session = Depends(get_db)) -> dict:
    """本地开发回退；生产以 Host resolve 为准。"""
    site = db.query(Site).filter(Site.slug == slug, Site.status == "active").first()
    if not site:
        raise HTTPException(status_code=404, detail="site not found")
    return site_public_dict(db, site)
