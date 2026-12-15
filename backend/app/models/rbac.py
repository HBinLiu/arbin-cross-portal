from datetime import datetime

from sqlalchemy import DateTime, String, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base

ROLE_PERMISSIONS: dict[str, set[str]] = {
    "super_admin": {
        "staff.manage",
        "site.create",
        "site.update",
        "site.disable",
        "site.domain.manage",
        "site.enter",
        "plan.manage",
        "member.read",
        "member.write",
        "order.read",
        "order.refund",
        "credit.adjust",
        "cms.access",
        "analytics.read",
        "audit.read",
        "feature_flag.manage",
    },
    "site_ops": {
        "site.update",
        "site.domain.manage",
        "plan.manage",
        "member.read",
        "member.write",
        "order.read",
        "cms.access",
        "analytics.read",
        "feature_flag.manage",
    },
    "finance_ro": {
        "member.read",
        "order.read",
        "analytics.read",
        "audit.read",
    },
}


class Staff(Base):
    __tablename__ = "staff"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    role: Mapped[str] = mapped_column(String(32), default="site_ops")
    status: Mapped[str] = mapped_column(String(32), default="active")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    def permissions(self) -> set[str]:
        return set(ROLE_PERMISSIONS.get(self.role, set()))

    @property
    def is_super_admin(self) -> bool:
        return self.role == "super_admin"


class StaffSiteScope(Base):
    __tablename__ = "staff_site_scopes"
    __table_args__ = (UniqueConstraint("staff_id", "site_id", name="uq_staff_site"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    staff_id: Mapped[str] = mapped_column(String(36), index=True)
    site_id: Mapped[str] = mapped_column(String(36), index=True)