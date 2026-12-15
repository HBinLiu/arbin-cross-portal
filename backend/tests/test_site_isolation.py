def test_same_email_ok_on_two_sites_but_tokens_isolated(client):
    # admin login
    r = client.post("/api/v1/admin/login", json={"email": "admin@example.com", "password": "change-me-now"})
    assert r.status_code == 200, r.text
    admin_token = r.json()["access_token"]
    headers = {"Authorization": f"Bearer {admin_token}"}

    s1 = client.post("/api/v1/admin/sites", json={"slug": "site-a", "name": "A"}, headers=headers)
    s2 = client.post("/api/v1/admin/sites", json={"slug": "site-b", "name": "B"}, headers=headers)
    assert s1.status_code == 200 and s2.status_code == 200
    site_a = s1.json()["id"]
    site_b = s2.json()["id"]

    ra = client.post(
        f"/api/v1/sites/{site_a}/auth/register",
        json={"email": "same@example.com", "password": "secret12"},
    )
    rb = client.post(
        f"/api/v1/sites/{site_b}/auth/register",
        json={"email": "same@example.com", "password": "secret12"},
    )
    assert ra.status_code == 200 and rb.status_code == 200
    token_a = ra.json()["access_token"]

    # user A cannot create order on site B
    plan = client.post(
        f"/api/v1/admin/sites/{site_b}/plans",
        json={"name": "M", "period": "month", "price_cents": 100},
        headers=headers,
    )
    assert plan.status_code == 200
    bad = client.post(
        f"/api/v1/sites/{site_b}/orders",
        json={"sku_type": "subscription", "sku_id": plan.json()["id"]},
        headers={"Authorization": f"Bearer {token_a}", "X-Site-Id": site_a},
    )
    assert bad.status_code == 403


def test_duplicate_email_on_same_site_rejected(client):
    r = client.post("/api/v1/admin/login", json={"email": "admin@example.com", "password": "change-me-now"})
    headers = {"Authorization": f"Bearer {r.json()['access_token']}"}
    site = client.post("/api/v1/admin/sites", json={"slug": "only", "name": "O"}, headers=headers).json()
    sid = site["id"]
    assert (
        client.post(
            f"/api/v1/sites/{sid}/auth/register",
            json={"email": "a@example.com", "password": "secret12"},
        ).status_code
        == 200
    )
    assert (
        client.post(
            f"/api/v1/sites/{sid}/auth/register",
            json={"email": "a@example.com", "password": "secret12"},
        ).status_code
        == 409
    )