from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import CreditPack, Order, Payment, Plan, SiteUser
from app.payments.fake import get_payment_provider
from app.schemas.common import OrderCreateIn
from app.security.deps import get_current_site_user
from app.services.credits import apply_credit_delta, get_or_create_wallet
from app.services.fulfillment import mark_payment_paid_and_fulfill
from app.services.ids import new_id

router = APIRouter(tags=["commerce"])


@router.get("/sites/{site_id}/catalog")
def catalog(site_id: str, db: Session = Depends(get_db)) -> dict:
    plans = db.query(Plan).filter(Plan.site_id == site_id, Plan.is_active.is_(True)).all()
    packs = db.query(CreditPack).filter(CreditPack.site_id == site_id, CreditPack.is_active.is_(True)).all()
    return {
        "plans": [{"id": p.id, "name": p.name, "period": p.period, "price_cents": p.price_cents} for p in plans],
        "credit_packs": [
            {"id": p.id, "name": p.name, "credits": p.credits, "price_cents": p.price_cents} for p in packs
        ],
    }


@router.post("/sites/{site_id}/orders")
def create_order(
    site_id: str,
    body: OrderCreateIn,
    db: Session = Depends(get_db),
    user: SiteUser = Depends(get_current_site_user),
) -> dict:
    if user.site_id != site_id:
        raise HTTPException(status_code=403, detail="site mismatch")

    if body.sku_type == "subscription":
        sku = db.get(Plan, body.sku_id)
        if not sku or sku.site_id != site_id or not sku.is_active:
            raise HTTPException(status_code=404, detail="plan not found")
        amount = sku.price_cents
        currency = sku.currency
    elif body.sku_type == "credit_pack":
        sku = db.get(CreditPack, body.sku_id)
        if not sku or sku.site_id != site_id or not sku.is_active:
            raise HTTPException(status_code=404, detail="pack not found")
        amount = sku.price_cents
        currency = sku.currency
    else:
        raise HTTPException(status_code=400, detail="invalid sku_type")

    order = Order(
        id=new_id(),
        site_id=site_id,
        user_id=user.id,
        sku_type=body.sku_type,
        sku_id=body.sku_id,
        amount_cents=amount,
        currency=currency,
        status="pending_payment",
    )
    db.add(order)
    db.flush()

    provider = get_payment_provider()
    created = provider.create_payment(
        order_id=order.id,
        amount_cents=amount,
        currency=currency,
        site_id=site_id,
    )
    payment = Payment(
        id=new_id(),
        order_id=order.id,
        site_id=site_id,
        provider=created.provider,
        provider_ref=created.provider_ref,
        status="created",
        amount_cents=amount,
    )
    db.add(payment)
    db.commit()
    return {
        "order_id": order.id,
        "payment_id": payment.id,
        "provider": created.provider,
        "provider_ref": created.provider_ref,
        "checkout": created.checkout_payload,
    }


@router.get("/sites/{site_id}/me")
def my_profile(
    site_id: str,
    db: Session = Depends(get_db),
    user: SiteUser = Depends(get_current_site_user),
) -> dict:
    if user.site_id != site_id:
        raise HTTPException(status_code=403, detail="site mismatch")
    return {"id": user.id, "email": user.email, "site_id": user.site_id}


@router.get("/sites/{site_id}/orders")
def list_my_orders(
    site_id: str,
    db: Session = Depends(get_db),
    user: SiteUser = Depends(get_current_site_user),
) -> dict:
    if user.site_id != site_id:
        raise HTTPException(status_code=403, detail="site mismatch")
    rows = (
        db.query(Order)
        .filter(Order.site_id == site_id, Order.user_id == user.id)
        .order_by(Order.created_at.desc())
        .all()
    )
    return {
        "items": [
            {
                "id": o.id,
                "sku_type": o.sku_type,
                "sku_id": o.sku_id,
                "amount_cents": o.amount_cents,
                "currency": o.currency,
                "status": o.status,
                "created_at": o.created_at.isoformat() if o.created_at else None,
            }
            for o in rows
        ]
    }


@router.post("/payments/fake/simulate/{provider_ref}")
def simulate_fake_pay(provider_ref: str, db: Session = Depends(get_db)) -> dict:
    provider = get_payment_provider()
    parsed = provider.parse_webhook({"provider_ref": provider_ref, "paid": True})
    try:
        order = mark_payment_paid_and_fulfill(
            db,
            provider=provider.name,
            provider_ref=parsed.provider_ref,
            raw=parsed.raw,
        )
        db.commit()
    except ValueError as exc:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return {"order_id": order.id, "status": order.status}


@router.get("/sites/{site_id}/me/wallet")
def my_wallet(
    site_id: str,
    db: Session = Depends(get_db),
    user: SiteUser = Depends(get_current_site_user),
) -> dict:
    if user.site_id != site_id:
        raise HTTPException(status_code=403, detail="site mismatch")
    wallet = get_or_create_wallet(db, site_id=site_id, user_id=user.id)
    db.commit()
    return {"balance": wallet.balance}


@router.post("/sites/{site_id}/me/credits/consume")
def consume_credits(
    site_id: str,
    amount: int,
    idempotency_key: str,
    db: Session = Depends(get_db),
    user: SiteUser = Depends(get_current_site_user),
) -> dict:
    if user.site_id != site_id:
        raise HTTPException(status_code=403, detail="site mismatch")
    if amount <= 0:
        raise HTTPException(status_code=400, detail="amount must be positive")
    try:
        wallet = apply_credit_delta(
            db,
            site_id=site_id,
            user_id=user.id,
            delta=-amount,
            reason="consume",
            idempotency_key=idempotency_key,
        )
        db.commit()
    except ValueError as exc:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return {"balance": wallet.balance}