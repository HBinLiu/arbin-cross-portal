from sqlalchemy import Boolean, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base, table_name
from app.models.mixins import TimestampMixin


class Site(TimestampMixin, Base):
    __tablename__ = table_name("sites")

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    slug: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(128))
    description: Mapped[str] = mapped_column(Text, default="")
    category: Mapped[str] = mapped_column(String(64), default="tool")  # 字典 site_category
    status: Mapped[str] = mapped_column(String(32), default="active")  # active|disabled
    allow_credits_without_sub: Mapped[bool] = mapped_column(Boolean, default=False)
