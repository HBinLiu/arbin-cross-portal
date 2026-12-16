from sqlalchemy.orm import Session

from app.config import get_settings
from app.models import Admin, DictItem, DictType, Role, RolePermission, Site
from app.models.permissions import (
    SEED_ROLE_META,
    SEED_ROLE_PERMISSIONS,
    SUPER_ADMIN_NAME,
    SUPER_ADMIN_ROLE,
)
from app.security.passwords import hash_password
from app.services.ids import new_id

# 内置字典种子（幂等）
_SEED_DICTS: list[tuple[str, str, str, list[tuple[str, str, int]]]] = [
    (
        "site_category",
        "站点类型",
        "站点分类",
        [
            ("tool", "工具站", 10),
        ],
    ),
]


def ensure_bootstrap_superadmin(db: Session) -> None:
    settings = get_settings()
    email = settings.bootstrap_superadmin_email.lower()
    existing = db.query(Admin).filter(Admin.email == email).first()
    if existing:
        return
    db.add(
        Admin(
            id=new_id(),
            email=email,
            password_hash=hash_password(settings.bootstrap_superadmin_password),
            password=settings.bootstrap_superadmin_password,
            role="super_admin",
        )
    )
    db.commit()


def ensure_seed_roles(db: Session) -> None:
    """幂等：超管系统角色 + 默认运营/财务角色及权限。"""
    super_row = db.query(Role).filter(Role.code == SUPER_ADMIN_ROLE).first()
    if not super_row:
        db.add(
            Role(
                id=new_id(),
                code=SUPER_ADMIN_ROLE,
                name=SUPER_ADMIN_NAME,
                description="系统内置，拥有全部权限",
                status="active",
                is_system=True,
            )
        )
    else:
        super_row.name = SUPER_ADMIN_NAME
        super_row.is_system = True
        super_row.status = "active"

    for code, (name, description) in SEED_ROLE_META.items():
        row = db.query(Role).filter(Role.code == code).first()
        if not row:
            db.add(
                Role(
                    id=new_id(),
                    code=code,
                    name=name,
                    description=description,
                    status="active",
                    is_system=False,
                )
            )
            db.flush()
            for perm in sorted(SEED_ROLE_PERMISSIONS.get(code, set())):
                db.add(RolePermission(id=new_id(), role_code=code, permission=perm))
        else:
            # 仅当该角色尚无任何权限行时补种子，避免覆盖运营已改的分配
            has_any = (
                db.query(RolePermission).filter(RolePermission.role_code == code).first() is not None
            )
            if not has_any:
                for perm in sorted(SEED_ROLE_PERMISSIONS.get(code, set())):
                    db.add(RolePermission(id=new_id(), role_code=code, permission=perm))
    db.commit()


def ensure_seed_dicts(db: Session) -> None:
    for code, name, description, items in _SEED_DICTS:
        dtype = db.query(DictType).filter(DictType.code == code).first()
        if not dtype:
            dtype = DictType(id=new_id(), code=code, name=name, description=description)
            db.add(dtype)
            db.flush()
        for value, label, sort in items:
            exists = (
                db.query(DictItem)
                .filter(DictItem.type_code == code, DictItem.value == value)
                .first()
            )
            if exists:
                continue
            db.add(
                DictItem(
                    id=new_id(),
                    type_code=code,
                    value=value,
                    label=label,
                    sort=sort,
                )
            )
    db.commit()


_TOOL_DEMO_SITES: list[tuple[str, str, str]] = [
    ("humanizer", "PlainlyWrite", "AI text humanizer"),
    ("detector", "SignalCheck", "Light AI-writing detector"),
    ("tone-shift", "ToneShift", "Tone conversion tool"),
    ("summarizer", "Briefly", "Long-text summarizer"),
    ("seo-meta", "MetaSpark", "SEO title and meta generator"),
]


def ensure_tool_demo_sites(db: Session) -> None:
    """幂等：为首批轻量工具站创建 site 行（slug 固定，便于本地 .env /sites/slug）。"""
    from app.services.site_branding import upsert_brand
    from app.services.site_host import tool_id_from_slug

    for slug, name, description in _TOOL_DEMO_SITES:
        site = db.query(Site).filter(Site.slug == slug).first()
        tool_id = tool_id_from_slug(slug)
        if site is None:
            site = Site(
                id=new_id(),
                slug=slug,
                name=name,
                description=description,
                category="tool",
                tool_id=tool_id,
                status="active",
                allow_credits_without_sub=True,
            )
            db.add(site)
            db.flush()
        else:
            if not site.tool_id:
                site.tool_id = tool_id
            db.flush()
        upsert_brand(db, site, brand_name=name)
    db.commit()
