from datetime import UTC, datetime, timedelta

from sqlalchemy.orm import Session

from app.config import PLAN_DAYS
from app.models import CreditPack, Order, Payment, Plan, Subscription
from app.services.credits import apply_credit_delta
from app.services.ids import new_id


def fulfill_paid_order(db: Session, payment: Payment) -> Order:
    """Idempotent fulfillment keyed by payment row already marked paid path."""
    order = db.get(Order, payment.order_id)
    if not order:
        raise ValueError("order missing")
    if order.status == "fulfilled":
        return order
    if order.status not in {"pending_payment", "paid"}:
        raise ValueError(f"cannot fulfill order in status={order.status}")

    if order.sku_type == "subscription":
        plan = db.get(Plan, order.sku_id)
        if not plan or plan.site_id != order.site_id:
            raise ValueError("plan mismatch")
        days = PLAN_DAYS[plan.period]
        now = datetime.now(UTC)
        db.add(
            Subscription(
                id=new_id(),
                site_id=order.site_id,
                user_id=order.user_id,
                plan_id=plan.id,
                status="active",
                starts_at=now,
                ends_at=now + timedelta(days=days),
            )
        )
    elif order.sku_type == "credit_pack":
        pack = db.get(CreditPack, order.sku_id)
        if not pack or pack.site_id != order.site_id:
            raise ValueError("pack mismatch")
        apply_credit_delta(
            db,
            site_id=order.site_id,
            user_id=order.user_id,
            delta=pack.credits,
            reason="credit_pack_purchase",
            idempotency_key=f"pay:{payment.id}",
        )
    else:
        raise ValueError("unknown sku_type")

    order.status = "fulfilled"
    payment.status = "consumed"
    db.flush()
    return order


def mark_payment_paid_and_fulfill(db: Session, *, provider: str, provider_ref: str, raw: dict) -> Order:
    payment = (
        db.query(Payment)
        .filter(Payment.provider == provider, Payment.provider_ref == provider_ref)
        .with_for_update()
        .first()
    )
    if not payment:
        raise ValueError("payment not found")
    if payment.status in {"paid", "consumed"}:
        order = db.get(Order, payment.order_id)
        assert order
        if order.status != "fulfilled":
            return fulfill_paid_order(db, payment)
        return order

    payment.status = "paid"
    payment.raw_payload = str(raw)
    order = db.get(Order, payment.order_id)
    assert order
    order.status = "paid"
    db.flush()
    return fulfill_paid_order(db, payment)