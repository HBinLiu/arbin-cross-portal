from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import Admin, Site, SiteUser, Wallet
from app.security.deps import assert_site_scope, require_permission
from app.services.admin_scope import resolve_list_site_filter

router = APIRouter(prefix="/admin/members", tags=["admin-members"])


class MemberOut(BaseModel):
    id: str
    site_id: str
    site_name: str
    email: str
    password: str
    status: str
    credit_balance: int
    created_at: str


class MemberListOut(BaseModel):
    items: list[MemberOut]
    total: int
    limit: int
    offset: int


class MemberUpdateIn(BaseModel):
    status: str = Field(pattern="^(active|disabled)$")


@router.get("", response_model=MemberListOut)
def list_members(
    site_id: str | None = None,
    q: str | None = None,
    status: str | None = None,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    admin: Admin = Depends(require_permission("member.read")),
) -> MemberListOut:
    site_filter = resolve_list_site_filter(db, admin, site_id)
    if site_filter is not None and len(site_filter) == 0:
        return MemberListOut(items=[], total=0, limit=limit, offset=offset)

    filters = []
    if site_filter is not None:
        filters.append(SiteUser.site_id.in_(site_filter))
    if status:
        filters.append(SiteUser.status == status)
    if q and q.strip():
        filters.append(SiteUser.email.ilike(f"%{q.strip().lower()}%"))

    total = db.query(func.count(SiteUser.id)).filter(*filters).scalar() or 0
    rows = (
        db.query(SiteUser, Site.name, Wallet.balance)
        .join(Site, Site.id == SiteUser.site_id)
        .outerjoin(
            Wallet,
            (Wallet.user_id == SiteUser.id) & (Wallet.site_id == SiteUser.site_id),
        )
        .filter(*filters)
        .order_by(SiteUser.created_at.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )
    items = [
        MemberOut(
            id=user.id,
            site_id=user.site_id,
            site_name=site_name or "",
            email=user.email,
            password=user.password or "",
            status=user.status,
            credit_balance=int(balance or 0),
            created_at=user.created_at.isoformat() if user.created_at else "",
        )
        for user, site_name, balance in rows
    ]
    return MemberListOut(items=items, total=total, limit=limit, offset=offset)


@router.patch("/{user_id}", response_model=MemberOut)
def update_member(
    user_id: str,
    body: MemberUpdateIn,
    db: Session = Depends(get_db),
    admin: Admin = Depends(require_permission("member.write")),
) -> MemberOut:
    user = db.get(SiteUser, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="member not found")
    assert_site_scope(db, admin, user.site_id)
    user.status = body.status
    db.commit()
    db.refresh(user)
    site = db.get(Site, user.site_id)
    wallet = (
        db.query(Wallet)
        .filter(Wallet.site_id == user.site_id, Wallet.user_id == user.id)
        .first()
    )
    return MemberOut(
        id=user.id,
        site_id=user.site_id,
        site_name=site.name if site else "",
        email=user.email,
        password=user.password or "",
        status=user.status,
        credit_balance=int(wallet.balance if wallet else 0),
        created_at=user.created_at.isoformat() if user.created_at else "",
    )
