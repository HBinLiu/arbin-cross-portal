"""initial platform schema (con_* tables)

Revision ID: 0001
Revises:
Create Date: 2026-03-14

含表前缀 con_、站点 category、数据字典、角色权限、以及全部表的 created_at / updated_at。
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "0001"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_TS = sa.DateTime(timezone=True)
_NOW = sa.text("CURRENT_TIMESTAMP")


def _timestamps() -> list[sa.Column]:
    return [
        sa.Column("created_at", _TS, nullable=False, server_default=_NOW),
        sa.Column("updated_at", _TS, nullable=False, server_default=_NOW),
    ]


def upgrade() -> None:
    # —— 站点 ——
    op.create_table(
        "con_sites",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("slug", sa.String(64), nullable=False),
        sa.Column("name", sa.String(128), nullable=False),
        sa.Column("description", sa.Text(), nullable=False, server_default=""),
        sa.Column("category", sa.String(64), nullable=False),
        sa.Column("status", sa.String(32), nullable=False),
        sa.Column("allow_credits_without_sub", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        *_timestamps(),
    )
    op.create_index("ix_con_sites_slug", "con_sites", ["slug"], unique=True)

    # —— 站点会员 ——
    op.create_table(
        "con_site_users",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("site_id", sa.String(36), nullable=False),
        sa.Column("email", sa.String(255), nullable=False),
        sa.Column("password_hash", sa.String(255), nullable=False),
        sa.Column("password", sa.String(255), nullable=False, server_default=""),
        sa.Column("status", sa.String(32), nullable=False),
        *_timestamps(),
        sa.UniqueConstraint("site_id", "email", name="uq_con_site_users_site_email"),
    )
    op.create_index("ix_con_site_users_site_id", "con_site_users", ["site_id"])

    # —— RBAC（角色 / 权限码） ——
    op.create_table(
        "con_roles",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("code", sa.String(64), nullable=False),
        sa.Column("name", sa.String(128), nullable=False),
        sa.Column("description", sa.Text(), nullable=False, server_default=""),
        sa.Column("status", sa.String(32), nullable=False, server_default="active"),
        sa.Column("is_system", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        *_timestamps(),
    )
    op.create_index("ix_con_roles_code", "con_roles", ["code"], unique=True)

    op.create_table(
        "con_role_permissions",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("role_code", sa.String(64), nullable=False),
        sa.Column("permission", sa.String(64), nullable=False),
        *_timestamps(),
        sa.UniqueConstraint("role_code", "permission", name="uq_con_role_perm"),
    )
    op.create_index("ix_con_role_permissions_role_code", "con_role_permissions", ["role_code"])

    # —— 中台管理账号 ——
    op.create_table(
        "con_admins",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("email", sa.String(255), nullable=False),
        sa.Column("password_hash", sa.String(255), nullable=False),
        sa.Column("password", sa.String(255), nullable=False, server_default=""),
        sa.Column("role", sa.String(32), nullable=False),
        sa.Column("status", sa.String(32), nullable=False),
        *_timestamps(),
    )
    op.create_index("ix_con_admins_email", "con_admins", ["email"], unique=True)

    op.create_table(
        "con_admin_site_scopes",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("admin_id", sa.String(36), nullable=False),
        sa.Column("site_id", sa.String(36), nullable=False),
        *_timestamps(),
        sa.UniqueConstraint("admin_id", "site_id", name="uq_con_admin_site"),
    )

    # —— 数据字典 ——
    op.create_table(
        "con_dict_types",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("code", sa.String(64), nullable=False),
        sa.Column("name", sa.String(128), nullable=False),
        sa.Column("description", sa.Text(), nullable=False, server_default=""),
        sa.Column("status", sa.String(32), nullable=False, server_default="active"),
        *_timestamps(),
    )
    op.create_index("ix_con_dict_types_code", "con_dict_types", ["code"], unique=True)

    op.create_table(
        "con_dict_items",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("type_code", sa.String(64), nullable=False),
        sa.Column("value", sa.String(64), nullable=False),
        sa.Column("label", sa.String(128), nullable=False),
        sa.Column("sort", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("status", sa.String(32), nullable=False, server_default="active"),
        sa.Column("remark", sa.Text(), nullable=False, server_default=""),
        *_timestamps(),
        sa.UniqueConstraint("type_code", "value", name="uq_con_dict_item_type_value"),
    )
    op.create_index("ix_con_dict_items_type_code", "con_dict_items", ["type_code"])

    # —— 商品目录（套餐 / 积分包） ——
    op.create_table(
        "con_plans",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("site_id", sa.String(36), nullable=False),
        sa.Column("name", sa.String(128), nullable=False),
        sa.Column("period", sa.String(16), nullable=False),
        sa.Column("price_cents", sa.Integer(), nullable=False),
        sa.Column("currency", sa.String(8), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("entitlements_json", sa.Text(), nullable=False, server_default="[]"),
        *_timestamps(),
    )
    op.create_index("ix_con_plans_site_id", "con_plans", ["site_id"])

    op.create_table(
        "con_credit_packs",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("site_id", sa.String(36), nullable=False),
        sa.Column("name", sa.String(128), nullable=False),
        sa.Column("credits", sa.Integer(), nullable=False),
        sa.Column("price_cents", sa.Integer(), nullable=False),
        sa.Column("currency", sa.String(8), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        *_timestamps(),
    )

    # —— 订阅 / 积分 ——
    op.create_table(
        "con_subscriptions",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("site_id", sa.String(36), nullable=False),
        sa.Column("user_id", sa.String(36), nullable=False),
        sa.Column("plan_id", sa.String(36), nullable=False),
        sa.Column("status", sa.String(32), nullable=False),
        sa.Column("starts_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("ends_at", sa.DateTime(timezone=True), nullable=False),
        *_timestamps(),
    )

    op.create_table(
        "con_wallets",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("site_id", sa.String(36), nullable=False),
        sa.Column("user_id", sa.String(36), nullable=False),
        sa.Column("balance", sa.Integer(), nullable=False, server_default="0"),
        *_timestamps(),
        sa.UniqueConstraint("site_id", "user_id", name="uq_con_wallet_site_user"),
    )

    op.create_table(
        "con_credit_ledger",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("site_id", sa.String(36), nullable=False),
        sa.Column("user_id", sa.String(36), nullable=False),
        sa.Column("delta", sa.Integer(), nullable=False),
        sa.Column("reason", sa.String(64), nullable=False),
        sa.Column("idempotency_key", sa.String(128), nullable=False),
        *_timestamps(),
        sa.UniqueConstraint("site_id", "idempotency_key", name="uq_con_ledger_idem"),
    )

    # —— 订单 / 支付 ——
    op.create_table(
        "con_orders",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("site_id", sa.String(36), nullable=False),
        sa.Column("user_id", sa.String(36), nullable=False),
        sa.Column("sku_type", sa.String(32), nullable=False),
        sa.Column("sku_id", sa.String(36), nullable=False),
        sa.Column("amount_cents", sa.Integer(), nullable=False),
        sa.Column("currency", sa.String(8), nullable=False),
        sa.Column("status", sa.String(32), nullable=False),
        *_timestamps(),
    )

    op.create_table(
        "con_payments",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("order_id", sa.String(36), nullable=False),
        sa.Column("site_id", sa.String(36), nullable=False),
        sa.Column("provider", sa.String(32), nullable=False),
        sa.Column("provider_ref", sa.String(128), nullable=False),
        sa.Column("status", sa.String(32), nullable=False),
        sa.Column("amount_cents", sa.Integer(), nullable=False),
        sa.Column("raw_payload", sa.Text(), nullable=False, server_default="{}"),
        *_timestamps(),
        sa.UniqueConstraint("provider", "provider_ref", name="uq_con_provider_ref"),
    )


def downgrade() -> None:
    for table in [
        "con_payments",
        "con_orders",
        "con_credit_ledger",
        "con_wallets",
        "con_subscriptions",
        "con_credit_packs",
        "con_plans",
        "con_dict_items",
        "con_dict_types",
        "con_admin_site_scopes",
        "con_admins",
        "con_role_permissions",
        "con_roles",
        "con_site_users",
        "con_sites",
    ]:
        op.drop_table(table)
