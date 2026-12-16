"""Host normalization and site resolve helpers."""

from __future__ import annotations

import json
from typing import Any

from sqlalchemy.orm import Session

from app.models import Site, SiteBrand, SiteDomain
from app.services.ai_tools import TOOL_IDS

# slug (kebab) → tool_id (snake) for demo sites
SLUG_TO_TOOL: dict[str, str] = {
    "humanizer": "humanizer",
    "detector": "detector",
    "tone-shift": "tone_shift",
    "summarizer": "summarizer",
    "seo-meta": "seo_meta",
}

# Minimal theme/copy defaults when brand row missing (frontend also has richer configs)
_TOOL_BRAND_DEFAULTS: dict[str, dict[str, Any]] = {
    "humanizer": {
        "brand_name": "PlainlyWrite",
        "theme": {
            "accent": "#1f6b45",
            "accentSoft": "#d7ebda",
            "ink": "#14201a",
            "muted": "#4a5c52",
            "surface": "#ffffff",
            "canvas": "#eef3ec",
        },
        "copy": {
            "tagline": {"en": "Make AI drafts sound natural", "zh": "让 AI 草稿读起来更自然"},
            "description": {
                "en": "Paste stiff or generic AI copy and get a clearer rewrite.",
                "zh": "粘贴生硬或套路化的 AI 文案，得到更清晰的改写。",
            },
        },
    },
    "detector": {
        "brand_name": "SignalCheck",
        "theme": {
            "accent": "#1d4f91",
            "accentSoft": "#d9e6f6",
            "ink": "#121826",
            "muted": "#4b5568",
            "surface": "#ffffff",
            "canvas": "#eef2f7",
        },
        "copy": {
            "tagline": {"en": "A clear signal for AI-looking prose", "zh": "快速判断文本是否像 AI 写的"},
            "description": {
                "en": "Get a 0–100 score plus plain-language reasons.",
                "zh": "得到 0–100 分与通俗理由。",
            },
        },
    },
    "tone_shift": {
        "brand_name": "ToneShift",
        "theme": {
            "accent": "#9a3412",
            "accentSoft": "#f3e0d4",
            "ink": "#1c1410",
            "muted": "#6b5346",
            "surface": "#ffffff",
            "canvas": "#f6efe8",
        },
        "copy": {
            "tagline": {"en": "Change the tone, keep the point", "zh": "换语气，不改要点"},
            "description": {
                "en": "Pick a voice and rewrite in one pass.",
                "zh": "选择语气，一次完成改写。",
            },
        },
    },
    "summarizer": {
        "brand_name": "Briefly",
        "theme": {
            "accent": "#0f766e",
            "accentSoft": "#d5efeb",
            "ink": "#10241f",
            "muted": "#456059",
            "surface": "#ffffff",
            "canvas": "#eaf3f1",
        },
        "copy": {
            "tagline": {"en": "Long text, short takeaways", "zh": "长文变短，抓住要点"},
            "description": {
                "en": "Turn articles into a short or medium brief.",
                "zh": "把文章收成短摘要或中等篇幅要点。",
            },
        },
    },
    "seo_meta": {
        "brand_name": "MetaSpark",
        "theme": {
            "accent": "#b45309",
            "accentSoft": "#f5e6d3",
            "ink": "#1c140c",
            "muted": "#6b5746",
            "surface": "#ffffff",
            "canvas": "#f4eee6",
        },
        "copy": {
            "tagline": {"en": "Titles and metas that fit the SERP", "zh": "适配搜索结果的标题与描述"},
            "description": {
                "en": "Generate SEO title, meta description, and OG copy.",
                "zh": "生成 SEO 标题、描述与 OG 文案。",
            },
        },
    },
}


def normalize_host(host: str) -> str:
    h = (host or "").strip().lower().rstrip(".")
    if not h:
        return ""
    # strip brackets for IPv6 literals then port
    if h.startswith("[") and "]" in h:
        h = h[1 : h.index("]")]
    elif h.count(":") == 1:
        # hostname:port (not IPv6)
        h = h.split(":", 1)[0]
    return h


def tool_id_from_slug(slug: str) -> str:
    return SLUG_TO_TOOL.get(slug, slug.replace("-", "_"))


def validate_tool_id(tool_id: str | None) -> str:
    tid = (tool_id or "").strip()
    if not tid:
        return ""
    if tid not in TOOL_IDS:
        raise ValueError(f"unknown tool_id: {tid}")
    return tid


def default_brand_payload(tool_id: str, brand_name: str | None = None) -> dict[str, Any]:
    base = _TOOL_BRAND_DEFAULTS.get(tool_id) or {
        "brand_name": brand_name or tool_id or "Site",
        "theme": {},
        "copy": {},
    }
    out = {
        "brand_name": brand_name or base.get("brand_name") or tool_id or "Site",
        "logo_url": "",
        "favicon_url": "",
        "theme": dict(base.get("theme") or {}),
        "copy": dict(base.get("copy") or {}),
        "locale_default": "auto",
    }
    return out


def brand_to_dict(brand: SiteBrand | None, *, tool_id: str, fallback_name: str) -> dict[str, Any]:
    defaults = default_brand_payload(tool_id, fallback_name)
    if brand is None:
        return defaults
    try:
        theme = json.loads(brand.theme_json or "{}")
    except json.JSONDecodeError:
        theme = {}
    try:
        copy = json.loads(brand.copy_json or "{}")
    except json.JSONDecodeError:
        copy = {}
    return {
        "brand_name": brand.brand_name or defaults["brand_name"],
        "logo_url": brand.logo_url or "",
        "favicon_url": brand.favicon_url or "",
        "theme": {**defaults["theme"], **(theme if isinstance(theme, dict) else {})},
        "copy": {**defaults["copy"], **(copy if isinstance(copy, dict) else {})},
        "locale_default": brand.locale_default or "auto",
    }


def site_public_dict(db: Session, site: Site) -> dict[str, Any]:
    brand = db.query(SiteBrand).filter(SiteBrand.site_id == site.id).first()
    brand_dict = brand_to_dict(brand, tool_id=site.tool_id or "", fallback_name=site.name)
    return {
        "id": site.id,
        "slug": site.slug,
        "name": site.name,
        "category": site.category,
        "tool_id": site.tool_id or "",
        "status": site.status,
        "brand": brand_dict,
        "locale_default": brand_dict.get("locale_default") or "auto",
    }


def resolve_site_by_host(db: Session, host: str) -> tuple[Site | None, str | None]:
    """Returns (site, error_code). error_code: not_found | disabled."""
    normalized = normalize_host(host)
    if not normalized:
        return None, "not_found"
    domain = db.query(SiteDomain).filter(SiteDomain.host == normalized).first()
    if not domain:
        return None, "not_found"
    site = db.query(Site).filter(Site.id == domain.site_id).first()
    if not site:
        return None, "not_found"
    if site.status != "active":
        return site, "disabled"
    return site, None
