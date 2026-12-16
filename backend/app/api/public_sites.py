from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import Site

router = APIRouter(prefix="/sites", tags=["sites-public"])


@router.get("/by-slug/{slug}")
def site_by_slug(slug: str, db: Session = Depends(get_db)) -> dict:
    site = db.query(Site).filter(Site.slug == slug, Site.status == "active").first()
    if not site:
        raise HTTPException(status_code=404, detail="site not found")
    return {"id": site.id, "slug": site.slug, "name": site.name, "category": site.category}
