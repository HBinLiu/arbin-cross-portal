from sqlalchemy.orm import Session

from app.models import CreditLedger, Wallet
from app.services.ids import new_id


def get_or_create_wallet(db: Session, *, site_id: str, user_id: str) -> Wallet:
    wallet = (
        db.query(Wallet)
        .filter(Wallet.site_id == site_id, Wallet.user_id == user_id)
        .with_for_update()
        .first()
    )
    if wallet:
        return wallet
    wallet = Wallet(id=new_id(), site_id=site_id, user_id=user_id, balance=0)
    db.add(wallet)
    db.flush()
    return wallet


def apply_credit_delta(
    db: Session,
    *,
    site_id: str,
    user_id: str,
    delta: int,
    reason: str,
    idempotency_key: str,
) -> Wallet:
    existing = (
        db.query(CreditLedger)
        .filter(CreditLedger.site_id == site_id, CreditLedger.idempotency_key == idempotency_key)
        .first()
    )
    if existing:
        return get_or_create_wallet(db, site_id=site_id, user_id=user_id)

    wallet = get_or_create_wallet(db, site_id=site_id, user_id=user_id)
    if delta < 0 and wallet.balance + delta < 0:
        raise ValueError("insufficient credits")

    wallet.balance += delta
    db.add(
        CreditLedger(
            id=new_id(),
            site_id=site_id,
            user_id=user_id,
            delta=delta,
            reason=reason,
            idempotency_key=idempotency_key,
        )
    )
    db.flush()
    return wallet