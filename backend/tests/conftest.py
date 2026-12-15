import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.bootstrap import ensure_seed_dicts, ensure_seed_roles
from app.db import Base, get_db
from app.main import app
from app.models import Admin
from app.security.passwords import hash_password
from app.services.ids import new_id


@pytest.fixture()
def db_session():
    engine = create_engine(
        "sqlite+pysqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    TestingSession = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    session = TestingSession()
    session.add(
        Admin(
            id=new_id(),
            email="admin@example.com",
            password_hash=hash_password("change-me-now"),
            password="change-me-now",
            role="super_admin",
        )
    )
    session.commit()
    ensure_seed_roles(session)
    ensure_seed_dicts(session)
    try:
        yield session
    finally:
        session.close()


@pytest.fixture()
def client(db_session):
    def _override():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = _override
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()