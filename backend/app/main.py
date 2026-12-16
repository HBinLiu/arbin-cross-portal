from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import (
    admin_auth,
    admin_catalog,
    admin_dicts,
    admin_members,
    admin_orders,
    admin_roles,
    admin_sites,
    admin_admins,
    commerce,
    public_sites,
    site_auth,
    site_tools,
)
from app.bootstrap import (
    ensure_bootstrap_superadmin,
    ensure_seed_dicts,
    ensure_seed_roles,
    ensure_tool_demo_sites,
)
from app.config import get_settings
from app.db import SessionLocal


@asynccontextmanager
async def lifespan(_app: FastAPI):
    db = SessionLocal()
    try:
        ensure_bootstrap_superadmin(db)
        ensure_seed_roles(db)
        ensure_seed_dicts(db)
        ensure_tool_demo_sites(db)
    except Exception:
        # DB may be unavailable at import/test time; ignore — migrations handle schema
        db.rollback()
    finally:
        db.close()
    yield


app = FastAPI(title="Arbin Control API", version="0.1.0", lifespan=lifespan)
settings = get_settings()
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list or ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(admin_auth.router, prefix="/api/v1")
app.include_router(admin_sites.router, prefix="/api/v1")
app.include_router(admin_catalog.router, prefix="/api/v1")
app.include_router(admin_dicts.router, prefix="/api/v1")
app.include_router(admin_roles.router, prefix="/api/v1")
app.include_router(admin_admins.router, prefix="/api/v1")
app.include_router(admin_members.router, prefix="/api/v1")
app.include_router(admin_orders.router, prefix="/api/v1")
app.include_router(public_sites.router, prefix="/api/v1")
app.include_router(site_auth.router, prefix="/api/v1")
app.include_router(commerce.router, prefix="/api/v1")
app.include_router(site_tools.router, prefix="/api/v1")


@app.get("/health")
def health() -> dict:
    return {"ok": True}