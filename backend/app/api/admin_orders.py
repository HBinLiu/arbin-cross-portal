from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import Order, Site, SiteUser, Admin
from app.security.deps import require_permission
from app.services.admin_scope import resolve_list_site_filter

router = APIRouter(prefix="/admin/orders", tags=["admin-orders"])


class OrderOut(BaseModel):
    id: str
    site_id: str
    site_name: str
    user_id: str
    user_email: str
    sku_type: str
    sku_id: str
    amount_cents: int
    currency: str
    status: str
    created_at: str


class OrderListOut(BaseModel):
    items: list[OrderOut]
    total: int
    limit: int
    offset: int


@router.get("", response_model=OrderListOut)
def list_orders(
    site_id: str | None = None,
    status: str | None = None,
    sku_type: str | None = None,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    admin: Admin = Depends(require_permission("order.read")),
) -> OrderListOut:
    site_filter = resolve_list_site_filter(db, admin, site_id)
    if site_filter is not None and len(site_filter) == 0:
        return OrderListOut(items=[], total=0, limit=limit, offset=offset)

    filters = []
    if site_filter is not None:
        filters.append(Order.site_id.in_(site_filter))
    if status:
        filters.append(Order.status == status)
    if sku_type:
        filters.append(Order.sku_type == sku_type)

    total = db.query(func.count(Order.id)).filter(*filters).scalar() or 0
    rows = (
        db.query(Order, Site.name, SiteUser.email)
        .join(Site, Site.id == Order.site_id)
        .outerjoin(SiteUser, SiteUser.id == Order.user_id)
        .filter(*filters)
        .order_by(Order.created_at.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )
    items = [
        OrderOut(
            id=order.id,
            site_id=order.site_id,
            site_name=site_name or "",
            user_id=order.user_id,
            user_email=email or "",
            sku_type=order.sku_type,
            sku_id=order.sku_id,
            amount_cents=order.amount_cents,
            currency=order.currency,
            status=order.status,
            created_at=order.created_at.isoformat() if order.created_at else "",
        )
        for order, site_name, email in rows
    ]
    return OrderListOut(items=items, total=total, limit=limit, offset=offset)
