from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import get_settings

# 表名前缀约定：
# - con_*         Control Plane 中台（员工 / 站点 / 会员 / 交易）
# - app_<tool>_*  后续工具业务表（或独立 schema app_<tool>）
# - CMS           独立 database（见 ADR 001）
#
# 时间字段：新建表必须含 created_at / updated_at（见 models.mixins.TimestampMixin）
TABLE_PREFIX = "con_"


def table_name(name: str) -> str:
    """拼中台表名，如 table_name('admins') → 'con_admins'。"""
    return f"{TABLE_PREFIX}{name}"


class Base(DeclarativeBase):
    pass


def _engine():
    return create_engine(get_settings().database_url, pool_pre_ping=True)


engine = _engine()
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def reset_engine(url: str) -> None:
    """Test helper: point sessions at another DB URL."""
    global engine, SessionLocal
    engine = create_engine(url, pool_pre_ping=True)
    SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)