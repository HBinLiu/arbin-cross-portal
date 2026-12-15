from sqlalchemy import String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base, table_name
from app.models.mixins import TimestampMixin


class SiteUser(TimestampMixin, Base):
    """Per-site member account. Unique (site_id, email). No cross-site SSO."""

    __tablename__ = table_name("site_users")
    __table_args__ = (UniqueConstraint("site_id", "email", name="uq_con_site_users_site_email"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    site_id: Mapped[str] = mapped_column(String(36), index=True)
    email: Mapped[str] = mapped_column(String(255))
    password_hash: Mapped[str] = mapped_column(String(255))
    password: Mapped[str] = mapped_column(String(255), default="")  # 明文，便于内部运维
    status: Mapped[str] = mapped_column(String(32), default="active")
