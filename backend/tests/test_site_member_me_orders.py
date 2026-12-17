def _admin_headers(client):
    r = client.post("/api/v1/admin/login", json={"email": "admin@example.com", "password": "change-me-now"})
    assert r.status_code == 200
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def test_me_returns_email_for_site_user(client):
    headers = _admin_headers(client)
    site = client.post("/api/v1/admin/sites", json={"slug": "me-site", "name": "Me"}, headers=headers)
    assert site.status_code == 200
    site_id = site.json()["id"]
    reg = client.post(
        f"/api/v1/sites/{site_id}/auth/register",
        json={"email": "member@example.com", "password": "secret12"},
    )
    assert reg.status_code == 200
    token = reg.json()["access_token"]
    me = client.get(
        f"/api/v1/sites/{site_id}/me",
        headers={"Authorization": f"Bearer {token}", "X-Site-Id": site_id},
    )
    assert me.status_code == 200
    body = me.json()
    assert body["email"] == "member@example.com"
    assert body["site_id"] == site_id


def test_list_orders_only_own_on_site(client):
    headers = _admin_headers(client)
    site = client.post("/api/v1/admin/sites", json={"slug": "ord-site", "name": "Ord"}, headers=headers)
    site_id = site.json()["id"]
    pack = client.post(
        f"/api/v1/admin/sites/{site_id}/credit-packs",
        json={"name": "P", "credits": 100, "price_cents": 99},
        headers=headers,
    )
    assert pack.status_code == 200
    pack_id = pack.json()["id"]
    reg = client.post(
        f"/api/v1/sites/{site_id}/auth/register",
        json={"email": "buyer@example.com", "password": "secret12"},
    )
    token = reg.json()["access_token"]
    uh = {"Authorization": f"Bearer {token}", "X-Site-Id": site_id}
    order = client.post(
        f"/api/v1/sites/{site_id}/orders",
        json={"sku_type": "credit_pack", "sku_id": pack_id},
        headers=uh,
    )
    assert order.status_code == 200
    listed = client.get(f"/api/v1/sites/{site_id}/orders", headers=uh)
    assert listed.status_code == 200
    items = listed.json()["items"]
    assert len(items) >= 1
    assert items[0]["id"] == order.json()["order_id"]
    assert items[0]["sku_type"] == "credit_pack"
