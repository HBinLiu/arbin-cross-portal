"""site tool_id, domains, brands

Revision ID: 0002_site_brand_domains
Revises: 0001_initial
Create Date: 2026-12-16
"""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

revision = "0002_site_brand_domains"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "con_sites",
        sa.Column("tool_id", sa.String(length=64), nullable=False, server_default=""),
    )

    op.create_table(
        "con_site_domains",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("site_id", sa.String(length=36), nullable=False, index=True),
        sa.Column("host", sa.String(length=255), nullable=False),
        sa.Column("is_primary", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("CURRENT_TIMESTAMP"),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("CURRENT_TIMESTAMP"),
        ),
        sa.UniqueConstraint("host", name="uq_con_site_domains_host"),
    )
    op.create_index("ix_con_site_domains_host", "con_site_domains", ["host"])

    op.create_table(
        "con_site_brands",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("site_id", sa.String(length=36), nullable=False),
        sa.Column("brand_name", sa.String(length=128), nullable=False, server_default=""),
        sa.Column("logo_url", sa.String(length=512), nullable=False, server_default=""),
        sa.Column("favicon_url", sa.String(length=512), nullable=False, server_default=""),
        sa.Column("theme_json", sa.Text(), nullable=False, server_default="{}"),
        sa.Column("copy_json", sa.Text(), nullable=False, server_default="{}"),
        sa.Column("locale_default", sa.String(length=16), nullable=False, server_default="auto"),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("CURRENT_TIMESTAMP"),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("CURRENT_TIMESTAMP"),
        ),
        sa.UniqueConstraint("site_id", name="uq_con_site_brands_site"),
    )
    op.create_index("ix_con_site_brands_site_id", "con_site_brands", ["site_id"])


def downgrade() -> None:
    op.drop_table("con_site_brands")
    op.drop_table("con_site_domains")
    op.drop_column("con_sites", "tool_id")
