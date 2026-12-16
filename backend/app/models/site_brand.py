from sqlalchemy import Boolean, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base, table_name
from app.models.mixins import TimestampMixin


class SiteDomain(TimestampMixin, Base):
    __tablename__ = table_name("site_domains")
    __table_args__ = (UniqueConstraint("host", name="uq_con_site_domains_host"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    site_id: Mapped[str] = mapped_column(String(36), index=True)
    host: Mapped[str] = mapped_column(String(255), index=True)
    is_primary: Mapped[bool] = mapped_column(Boolean, default=False)


class SiteBrand(TimestampMixin, Base):
    """Per-site appearance. One row per site_id."""

    __tablename__ = table_name("site_brands")
    __table_args__ = (UniqueConstraint("site_id", name="uq_con_site_brands_site"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    site_id: Mapped[str] = mapped_column(String(36), index=True)
    brand_name: Mapped[str] = mapped_column(String(128), default="")
    logo_url: Mapped[str] = mapped_column(String(512), default="")
    favicon_url: Mapped[str] = mapped_column(String(512), default="")
    theme_json: Mapped[str] = mapped_column(Text, default="{}")
    copy_json: Mapped[str] = mapped_column(Text, default="{}")
    locale_default: Mapped[str] = mapped_column(String(16), default="auto")  # en|zh|auto
