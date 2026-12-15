from sqlalchemy import Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base, table_name
from app.models.mixins import TimestampMixin


class DictType(TimestampMixin, Base):
    """字典类型，如 site_category。"""

    __tablename__ = table_name("dict_types")

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    code: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(128))
    description: Mapped[str] = mapped_column(Text, default="")
    status: Mapped[str] = mapped_column(String(32), default="active")  # active|disabled


class DictItem(TimestampMixin, Base):
    """字典项：某 type 下的可选值。"""

    __tablename__ = table_name("dict_items")
    __table_args__ = (UniqueConstraint("type_code", "value", name="uq_con_dict_item_type_value"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    type_code: Mapped[str] = mapped_column(String(64), index=True)
    value: Mapped[str] = mapped_column(String(64))
    label: Mapped[str] = mapped_column(String(128))
    sort: Mapped[int] = mapped_column(Integer, default=0)
    status: Mapped[str] = mapped_column(String(32), default="active")  # active|disabled
    remark: Mapped[str] = mapped_column(Text, default="")
