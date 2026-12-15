from datetime import datetime

from sqlalchemy import Boolean, DateTime, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base, table_name
from app.models.mixins import TimestampMixin


class Plan(TimestampMixin, Base):
    __tablename__ = table_name("plans")

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    site_id: Mapped[str] = mapped_column(String(36), index=True)
    name: Mapped[str] = mapped_column(String(128))
    period: Mapped[str] = mapped_column(String(16))  # month|quarter|year
    price_cents: Mapped[int] = mapped_column(Integer)
    currency: Mapped[str] = mapped_column(String(8), default="CNY")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    entitlements_json: Mapped[str] = mapped_column(Text, default="[]")


class CreditPack(TimestampMixin, Base):
    __tablename__ = table_name("credit_packs")

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    site_id: Mapped[str] = mapped_column(String(36), index=True)
    name: Mapped[str] = mapped_column(String(128))
    credits: Mapped[int] = mapped_column(Integer)
    price_cents: Mapped[int] = mapped_column(Integer)
    currency: Mapped[str] = mapped_column(String(8), default="CNY")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)


class Subscription(TimestampMixin, Base):
    __tablename__ = table_name("subscriptions")

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    site_id: Mapped[str] = mapped_column(String(36), index=True)
    user_id: Mapped[str] = mapped_column(String(36), index=True)
    plan_id: Mapped[str] = mapped_column(String(36))
    status: Mapped[str] = mapped_column(String(32), default="active")  # active|expired|cancelled
    starts_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    ends_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    # No auto-renew fields by design.


class Wallet(TimestampMixin, Base):
    __tablename__ = table_name("wallets")
    __table_args__ = (UniqueConstraint("site_id", "user_id", name="uq_con_wallet_site_user"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    site_id: Mapped[str] = mapped_column(String(36), index=True)
    user_id: Mapped[str] = mapped_column(String(36), index=True)
    balance: Mapped[int] = mapped_column(Integer, default=0)


class CreditLedger(TimestampMixin, Base):
    __tablename__ = table_name("credit_ledger")
    __table_args__ = (UniqueConstraint("site_id", "idempotency_key", name="uq_con_ledger_idem"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    site_id: Mapped[str] = mapped_column(String(36), index=True)
    user_id: Mapped[str] = mapped_column(String(36), index=True)
    delta: Mapped[int] = mapped_column(Integer)
    reason: Mapped[str] = mapped_column(String(64))
    idempotency_key: Mapped[str] = mapped_column(String(128))


class Order(TimestampMixin, Base):
    __tablename__ = table_name("orders")

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    site_id: Mapped[str] = mapped_column(String(36), index=True)
    user_id: Mapped[str] = mapped_column(String(36), index=True)
    sku_type: Mapped[str] = mapped_column(String(32))  # subscription|credit_pack
    sku_id: Mapped[str] = mapped_column(String(36))
    amount_cents: Mapped[int] = mapped_column(Integer)
    currency: Mapped[str] = mapped_column(String(8), default="CNY")
    status: Mapped[str] = mapped_column(String(32), default="pending_payment")
    # pending_payment|paid|fulfilled|cancelled|refunded


class Payment(TimestampMixin, Base):
    __tablename__ = table_name("payments")
    __table_args__ = (UniqueConstraint("provider", "provider_ref", name="uq_con_provider_ref"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    order_id: Mapped[str] = mapped_column(String(36), index=True)
    site_id: Mapped[str] = mapped_column(String(36), index=True)
    provider: Mapped[str] = mapped_column(String(32), default="fake")
    provider_ref: Mapped[str] = mapped_column(String(128))
    status: Mapped[str] = mapped_column(String(32), default="created")
    amount_cents: Mapped[int] = mapped_column(Integer)
    raw_payload: Mapped[str] = mapped_column(Text, default="{}")
