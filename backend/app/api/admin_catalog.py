from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.config import PLAN_DAYS
from app.db import get_db
from app.models import CreditPack, Plan, Admin
from app.schemas.common import CreditPackCreateIn, PlanCreateIn
from app.security.deps import assert_site_scope, require_permission
from app.services.ids import new_id

router = APIRouter(prefix="/admin/sites/{site_id}", tags=["admin-catalog"])


@router.post("/plans")
def create_plan(
    site_id: str,
    body: PlanCreateIn,
    db: Session = Depends(get_db),
    admin: Admin = Depends(require_permission("plan.manage")),
) -> dict:
    assert_site_scope(db, admin, site_id)
    if body.period not in PLAN_DAYS:
        raise HTTPException(status_code=400, detail="invalid period")
    plan = Plan(
        id=new_id(),
        site_id=site_id,
        name=body.name,
        period=body.period,
        price_cents=body.price_cents,
        currency=body.currency,
    )
    db.add(plan)
    db.commit()
    return {"id": plan.id, "period": plan.period, "price_cents": plan.price_cents}


@router.post("/credit-packs")
def create_credit_pack(
    site_id: str,
    body: CreditPackCreateIn,
    db: Session = Depends(get_db),
    admin: Admin = Depends(require_permission("plan.manage")),
) -> dict:
    assert_site_scope(db, admin, site_id)
    pack = CreditPack(
        id=new_id(),
        site_id=site_id,
        name=body.name,
        credits=body.credits,
        price_cents=body.price_cents,
        currency=body.currency,
    )
    db.add(pack)
    db.commit()
    return {"id": pack.id, "credits": pack.credits, "price_cents": pack.price_cents}