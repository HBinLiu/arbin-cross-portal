def _admin_headers(client):
    r = client.post(
        "/api/v1/admin/login",
        json={"email": "admin@example.com", "password": "change-me-now"},
    )
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def test_list_members_and_orders_scoped(client):
    headers = _admin_headers(client)
    site = client.post(
        "/api/v1/admin/sites",
        json={"slug": "m-site", "name": "Members"},
        headers=headers,
    )
    assert site.status_code == 200, site.text
    site_id = site.json()["id"]

    reg = client.post(
        f"/api/v1/sites/{site_id}/auth/register",
        json={"email": "buyer@example.com", "password": "secret12"},
    )
    assert reg.status_code == 200, reg.text
    user_token = reg.json()["access_token"]
    user_headers = {"Authorization": f"Bearer {user_token}", "X-Site-Id": site_id}

    plan = client.post(
        f"/api/v1/admin/sites/{site_id}/plans",
        json={"name": "月", "period": "month", "price_cents": 990},
        headers=headers,
    )
    assert plan.status_code == 200
    order = client.post(
        f"/api/v1/sites/{site_id}/orders",
        json={"sku_type": "subscription", "sku_id": plan.json()["id"]},
        headers=user_headers,
    )
    assert order.status_code == 200, order.text

    members = client.get(f"/api/v1/admin/members?site_id={site_id}", headers=headers)
    assert members.status_code == 200, members.text
    body = members.json()
    assert body["total"] >= 1
    assert any(m["email"] == "buyer@example.com" for m in body["items"])

    orders = client.get(f"/api/v1/admin/orders?site_id={site_id}", headers=headers)
    assert orders.status_code == 200, orders.text
    assert orders.json()["total"] >= 1
    assert orders.json()["items"][0]["user_email"] == "buyer@example.com"

    mid = next(m["id"] for m in members.json()["items"] if m["email"] == "buyer@example.com")
    patched = client.patch(
        f"/api/v1/admin/members/{mid}",
        json={"status": "disabled"},
        headers=headers,
    )
    assert patched.status_code == 200
    assert patched.json()["status"] == "disabled"


def test_ops_cannot_see_out_of_scope_site(client):
    headers = _admin_headers(client)
    site_a = client.post(
        "/api/v1/admin/sites",
        json={"slug": "scope-a", "name": "A"},
        headers=headers,
    ).json()
    site_b = client.post(
        "/api/v1/admin/sites",
        json={"slug": "scope-b", "name": "B"},
        headers=headers,
    ).json()
    client.post(
        f"/api/v1/sites/{site_b['id']}/auth/register",
        json={"email": "secret@example.com", "password": "secret12"},
    )
    client.post(
        "/api/v1/admin/admins",
        json={
            "email": "ops-only@example.com",
            "password": "secret12",
            "role": "site_ops",
            "site_ids": [site_a["id"]],
        },
        headers=headers,
    )
    login = client.post(
        "/api/v1/admin/login",
        json={"email": "ops-only@example.com", "password": "secret12"},
    )
    ops = {"Authorization": f"Bearer {login.json()['access_token']}"}
    forbidden = client.get(f"/api/v1/admin/members?site_id={site_b['id']}", headers=ops)
    assert forbidden.status_code == 403
    allowed = client.get("/api/v1/admin/members", headers=ops)
    assert allowed.status_code == 200
    assert all(m["site_id"] == site_a["id"] for m in allowed.json()["items"])
