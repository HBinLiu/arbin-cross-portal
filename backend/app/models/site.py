from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base


class Site(Base):
    __tablename__ = "sites"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    slug: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(128))
    app_type: Mapped[str] = mapped_column(String(64), default="tool")
    status: Mapped[str] = mapped_column(String(32), default="active")  # active|disabled
    allow_credits_without_sub: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    domains: Mapped[list["SiteDomain"]] = relationship(back_populates="site")


class SiteDomain(Base):
    __tablename__ = "site_domains"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    site_id: Mapped[str] = mapped_column(String(36), ForeignKey("sites.id"), index=True)
    host: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    is_primary: Mapped[bool] = mapped_column(Boolean, default=False)
    dns_status: Mapped[str] = mapped_column(String(32), default="pending")  # pending|verified
    cert_status: Mapped[str] = mapped_column(String(32), default="pending")  # pending|ready

    site: Mapped[Site] = relationship(back_populates="domains")
