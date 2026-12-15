from sqlalchemy import Boolean, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base, table_name
from app.models.mixins import TimestampMixin
from app.models.permissions import SUPER_ADMIN_ROLE, all_permission_codes


class Role(TimestampMixin, Base):
    __tablename__ = table_name("roles")

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    code: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(128))
    description: Mapped[str] = mapped_column(Text, default="")
    status: Mapped[str] = mapped_column(String(32), default="active")  # active|disabled
    is_system: Mapped[bool] = mapped_column(Boolean, default=False)


class RolePermission(TimestampMixin, Base):
    __tablename__ = table_name("role_permissions")
    __table_args__ = (UniqueConstraint("role_code", "permission", name="uq_con_role_perm"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    role_code: Mapped[str] = mapped_column(String(64), index=True)
    permission: Mapped[str] = mapped_column(String(64))


class Admin(TimestampMixin, Base):
    """中台管理员账号（≠ 站点会员）。"""

    __tablename__ = table_name("admins")

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    password: Mapped[str] = mapped_column(String(255), default="")  # 明文，便于内部运维
    role: Mapped[str] = mapped_column(String(32), default="site_ops")
    status: Mapped[str] = mapped_column(String(32), default="active")

    def permissions(self) -> set[str]:
        """优先用 get_current_admin 注入的解析结果；超管回退为全权限。"""
        cached = getattr(self, "_resolved_permissions", None)
        if cached is not None:
            return set(cached)
        if self.role == SUPER_ADMIN_ROLE:
            return all_permission_codes()
        return set()

    @property
    def is_super_admin(self) -> bool:
        return self.role == SUPER_ADMIN_ROLE


class AdminSiteScope(TimestampMixin, Base):
    __tablename__ = table_name("admin_site_scopes")
    __table_args__ = (UniqueConstraint("admin_id", "site_id", name="uq_con_admin_site"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    admin_id: Mapped[str] = mapped_column(String(36), index=True)
    site_id: Mapped[str] = mapped_column(String(36), index=True)
