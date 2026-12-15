def _admin_headers(client):
    r = client.post(
        "/api/v1/admin/login",
        json={"email": "admin@example.com", "password": "change-me-now"},
    )
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def test_super_admin_has_all_permissions_and_roles_seeded(client):
    headers = _admin_headers(client)
    me = client.get("/api/v1/admin/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["site_scopes"] == ["*"]
    assert "admin.manage" in me.json()["permissions"]
    assert "dict.manage" in me.json()["permissions"]

    roles = client.get("/api/v1/admin/roles", headers=headers)
    assert roles.status_code == 200
    by_code = {r["code"]: r for r in roles.json()}
    assert by_code["super_admin"]["name"] == "平台超管"
    assert by_code["super_admin"]["is_system"] is True
    assert "admin.manage" in by_code["super_admin"]["permissions"]
    assert "site_ops" in by_code and "finance_ro" in by_code


def test_cannot_edit_super_admin_permissions(client):
    headers = _admin_headers(client)
    bad = client.patch(
        "/api/v1/admin/roles/super_admin",
        json={"permissions": ["order.read"], "name": "黑客"},
        headers=headers,
    )
    assert bad.status_code == 400


def test_create_role_and_assign_to_admin(client):
    headers = _admin_headers(client)
    created = client.post(
        "/api/v1/admin/roles",
        json={
            "code": "custom_ops",
            "name": "自定义运营",
            "permissions": ["member.read", "order.read"],
        },
        headers=headers,
    )
    assert created.status_code == 200, created.text
    assert set(created.json()["permissions"]) == {"member.read", "order.read"}

    site = client.post(
        "/api/v1/admin/sites",
        json={"slug": "ops-site", "name": "Ops"},
        headers=headers,
    )
    assert site.status_code == 200
    created_admin = client.post(
        "/api/v1/admin/admins",
        json={
            "email": "custom@example.com",
            "password": "secret12",
            "role": "custom_ops",
            "site_ids": [site.json()["id"]],
        },
        headers=headers,
    )
    assert created_admin.status_code == 200, created_admin.text

    login = client.post(
        "/api/v1/admin/login",
        json={"email": "custom@example.com", "password": "secret12"},
    )
    assert login.status_code == 200
    me = client.get(
        "/api/v1/admin/me",
        headers={"Authorization": f"Bearer {login.json()['access_token']}"},
    )
    assert me.status_code == 200
    assert set(me.json()["permissions"]) == {"member.read", "order.read"}
    assert client.get(
        "/api/v1/admin/admins",
        headers={"Authorization": f"Bearer {login.json()['access_token']}"},
    ).status_code == 403


def test_cannot_disable_self(client):
    headers = _admin_headers(client)
    me = client.get("/api/v1/admin/me", headers=headers).json()
    bad = client.patch(
        f"/api/v1/admin/admins/{me['id']}",
        json={"status": "disabled"},
        headers=headers,
    )
    assert bad.status_code == 400
