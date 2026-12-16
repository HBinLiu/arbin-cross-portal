from __future__ import annotations

import json
from typing import Any

from sqlalchemy.orm import Session

from app.models import Site, SiteBrand, SiteDomain
from app.services.ids import new_id
from app.services.site_host import default_brand_payload, normalize_host, validate_tool_id


def upsert_brand(
    db: Session,
    site: Site,
    *,
    brand_name: str | None = None,
    logo_url: str | None = None,
    favicon_url: str | None = None,
    theme: dict[str, Any] | None = None,
    copy: dict[str, Any] | None = None,
    locale_default: str | None = None,
) -> SiteBrand:
    defaults = default_brand_payload(site.tool_id or "", site.name)
    row = db.query(SiteBrand).filter(SiteBrand.site_id == site.id).first()
    if row is None:
        row = SiteBrand(
            id=new_id(),
            site_id=site.id,
            brand_name=brand_name if brand_name is not None else defaults["brand_name"],
            logo_url=logo_url if logo_url is not None else "",
            favicon_url=favicon_url if favicon_url is not None else "",
            theme_json=json.dumps(theme if theme is not None else defaults["theme"], ensure_ascii=False),
            copy_json=json.dumps(copy if copy is not None else defaults["copy"], ensure_ascii=False),
            locale_default=locale_default or "auto",
        )
        db.add(row)
        return row

    if brand_name is not None:
        row.brand_name = brand_name
    if logo_url is not None:
        row.logo_url = logo_url
    if favicon_url is not None:
        row.favicon_url = favicon_url
    if theme is not None:
        try:
            prev = json.loads(row.theme_json or "{}")
        except json.JSONDecodeError:
            prev = {}
        if not isinstance(prev, dict):
            prev = {}
        row.theme_json = json.dumps({**prev, **theme}, ensure_ascii=False)
    if copy is not None:
        try:
            prev_c = json.loads(row.copy_json or "{}")
        except json.JSONDecodeError:
            prev_c = {}
        if not isinstance(prev_c, dict):
            prev_c = {}
        row.copy_json = json.dumps({**prev_c, **copy}, ensure_ascii=False)
    if locale_default is not None:
        row.locale_default = locale_default
    return row


def add_hosts(db: Session, site_id: str, hosts: list[str], *, primary: str | None = None) -> list[SiteDomain]:
    created: list[SiteDomain] = []
    normalized_list = []
    for h in hosts:
        n = normalize_host(h)
        if n and n not in normalized_list:
            normalized_list.append(n)
    if not normalized_list:
        return created

    primary_host = normalize_host(primary) if primary else normalized_list[0]
    for n in normalized_list:
        exists = db.query(SiteDomain).filter(SiteDomain.host == n).first()
        if exists:
            if exists.site_id != site_id:
                raise ValueError(f"host taken: {n}")
            continue
        row = SiteDomain(
            id=new_id(),
            site_id=site_id,
            host=n,
            is_primary=(n == primary_host),
        )
        db.add(row)
        created.append(row)
    return created


def clone_site(
    db: Session,
    source: Site,
    *,
    slug: str,
    name: str,
    description: str = "",
    hosts: list[str] | None = None,
    brand_overrides: dict[str, Any] | None = None,
) -> Site:
    if db.query(Site).filter(Site.slug == slug).first():
        raise ValueError("slug taken")
    tool_id = validate_tool_id(source.tool_id) if source.tool_id else ""
    site = Site(
        id=new_id(),
        slug=slug,
        name=name,
        description=description or source.description or "",
        category=source.category or "tool",
        tool_id=tool_id or source.tool_id or "",
        status="active",
        allow_credits_without_sub=source.allow_credits_without_sub,
    )
    db.add(site)
    db.flush()

    src_brand = db.query(SiteBrand).filter(SiteBrand.site_id == source.id).first()
    overrides = brand_overrides or {}
    if src_brand:
        try:
            theme = json.loads(src_brand.theme_json or "{}")
        except json.JSONDecodeError:
            theme = {}
        try:
            copy = json.loads(src_brand.copy_json or "{}")
        except json.JSONDecodeError:
            copy = {}
        upsert_brand(
            db,
            site,
            brand_name=overrides.get("brand_name", src_brand.brand_name),
            logo_url=overrides.get("logo_url", src_brand.logo_url),
            favicon_url=overrides.get("favicon_url", src_brand.favicon_url),
            theme=overrides.get("theme", theme if isinstance(theme, dict) else {}),
            copy=overrides.get("copy", copy if isinstance(copy, dict) else {}),
            locale_default=overrides.get("locale_default", src_brand.locale_default),
        )
    else:
        upsert_brand(
            db,
            site,
            brand_name=overrides.get("brand_name", name),
            logo_url=overrides.get("logo_url"),
            favicon_url=overrides.get("favicon_url"),
            theme=overrides.get("theme"),
            copy=overrides.get("copy"),
            locale_default=overrides.get("locale_default"),
        )

    if hosts:
        add_hosts(db, site.id, hosts)
    return site
