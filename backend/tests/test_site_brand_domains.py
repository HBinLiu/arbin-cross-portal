"""Host resolve, clone, brand — multi-site brand deployment P0."""

from __future__ import annotations


def _admin_token(client) -> str:
    res = client.post(
        "/api/v1/admin/login",
        json={"email": "admin@example.com", "password": "change-me-now"},
    )
    assert res.status_code == 200, res.text
    return res.json()["access_token"]


def test_normalize_and_resolve_host(client):
    token = _admin_token(client)
    headers = {"Authorization": f"Bearer {token}"}
    created = client.post(
        "/api/v1/admin/sites",
        headers=headers,
        json={
            "slug": "plain-a",
            "name": "Plain A",
            "tool_id": "humanizer",
            "hosts": ["A.Example.COM:443", "www.a.example.com"],
            "brand": {"brand_name": "AlphaBrand", "theme": {"accent": "#111111"}},
        },
    )
    assert created.status_code == 200, created.text
    site = created.json()
    assert site["tool_id"] == "humanizer"

    r = client.get("/api/v1/sites/resolve", params={"host": "a.example.com"})
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["id"] == site["id"]
    assert body["brand"]["brand_name"] == "AlphaBrand"
    assert body["brand"]["theme"]["accent"] == "#111111"

    r2 = client.get("/api/v1/sites/resolve", params={"host": "www.a.example.com"})
    assert r2.status_code == 200
    assert r2.json()["id"] == site["id"]

    assert client.get("/api/v1/sites/resolve", params={"host": "missing.example.com"}).status_code == 404


def test_clone_copies_brand_not_shared_identity(client):
    token = _admin_token(client)
    headers = {"Authorization": f"Bearer {token}"}
    src = client.post(
        "/api/v1/admin/sites",
        headers=headers,
        json={
            "slug": "src-hum",
            "name": "Source",
            "tool_id": "humanizer",
            "hosts": ["src.example.com"],
            "brand": {"brand_name": "SourceBrand", "theme": {"accent": "#222222"}},
            "allow_credits_without_sub": True,
        },
    ).json()

    cloned = client.post(
        f"/api/v1/admin/sites/{src['id']}/clone",
        headers=headers,
        json={
            "slug": "dst-hum",
            "name": "Dest",
            "hosts": ["dst.example.com"],
            "brand": {"brand_name": "DestBrand"},
        },
    )
    assert cloned.status_code == 200, cloned.text
    dst = cloned.json()
    assert dst["id"] != src["id"]
    assert dst["tool_id"] == "humanizer"
    assert dst["allow_credits_without_sub"] is True

    a = client.get("/api/v1/sites/resolve", params={"host": "src.example.com"}).json()
    b = client.get("/api/v1/sites/resolve", params={"host": "dst.example.com"}).json()
    assert a["brand"]["brand_name"] == "SourceBrand"
    assert b["brand"]["brand_name"] == "DestBrand"
    assert a["id"] != b["id"]


def test_disabled_site_resolve_forbidden(client, db_session):
    from app.models import Site

    token = _admin_token(client)
    headers = {"Authorization": f"Bearer {token}"}
    created = client.post(
        "/api/v1/admin/sites",
        headers=headers,
        json={
            "slug": "off-site",
            "name": "Off",
            "tool_id": "detector",
            "hosts": ["off.example.com"],
        },
    ).json()
    site = db_session.query(Site).filter(Site.id == created["id"]).one()
    site.status = "disabled"
    db_session.commit()

    res = client.get("/api/v1/sites/resolve", params={"host": "off.example.com"})
    assert res.status_code == 403


def test_slug_includes_brand(client):
    token = _admin_token(client)
    headers = {"Authorization": f"Bearer {token}"}
    client.post(
        "/api/v1/admin/sites",
        headers=headers,
        json={"slug": "slug-brand", "name": "SlugBrand", "tool_id": "summarizer"},
    )
    res = client.get("/api/v1/sites/slug/slug-brand")
    assert res.status_code == 200
    body = res.json()
    assert body["tool_id"] == "summarizer"
    assert "brand" in body
    assert body["brand"]["brand_name"]


def test_host_taken_on_second_site(client):
    token = _admin_token(client)
    headers = {"Authorization": f"Bearer {token}"}
    client.post(
        "/api/v1/admin/sites",
        headers=headers,
        json={"slug": "h1", "name": "H1", "tool_id": "seo_meta", "hosts": ["shared.host.com"]},
    )
    res = client.post(
        "/api/v1/admin/sites",
        headers=headers,
        json={"slug": "h2", "name": "H2", "tool_id": "seo_meta", "hosts": ["shared.host.com"]},
    )
    assert res.status_code == 409
