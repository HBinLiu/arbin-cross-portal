from app.services.credits import apply_credit_delta


def _site_and_user(client):
    login = client.post(
        "/api/v1/admin/login",
        json={"email": "admin@example.com", "password": "change-me-now"},
    )
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    site = client.post(
        "/api/v1/admin/sites",
        json={"slug": "tool-site", "name": "Tool Site"},
        headers=headers,
    )
    assert site.status_code == 200, site.text
    sid = site.json()["id"]
    reg = client.post(
        f"/api/v1/sites/{sid}/auth/register",
        json={"email": "u@example.com", "password": "secret12"},
    )
    assert reg.status_code == 200, reg.text
    return sid, reg.json()["access_token"], headers


def test_detector_charges_and_returns_score(client):
    sid, token, _ = _site_and_user(client)
    text = (
        "Furthermore, it is important to note that we must delve into the robust landscape "
        "of innovation. Moreover, this seamless paradigm will empower teams to unlock value. "
        "Additionally, the cutting-edge approach underscores a pivotal shift overall."
    )
    res = client.post(
        f"/api/v1/sites/{sid}/tools/detector/run",
        json={"text": text, "idempotency_key": "det-1"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["credits_charged"] == 1
    assert body["balance"] == 49  # welcome 50 - 1
    assert "score" in body["result"]
    assert body["result"]["score"] >= 45


def test_humanizer_insufficient_credits(client, db_session):
    sid, token, _ = _site_and_user(client)
    from app.models import SiteUser

    user = db_session.query(SiteUser).filter(SiteUser.email == "u@example.com").one()
    # drain welcome credits
    apply_credit_delta(
        db_session,
        site_id=sid,
        user_id=user.id,
        delta=-50,
        reason="drain",
        idempotency_key="drain-1",
    )
    db_session.commit()

    res = client.post(
        f"/api/v1/sites/{sid}/tools/humanizer/run",
        json={"text": "Hello world, this is a short demo.", "idempotency_key": "h-1"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res.status_code == 402


def test_seo_meta_fake_llm(client):
    sid, token, _ = _site_and_user(client)
    res = client.post(
        f"/api/v1/sites/{sid}/tools/seo_meta/run",
        json={
            "text": "A productivity app for freelancers who track invoices and time.",
            "idempotency_key": "seo-1",
        },
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["credits_charged"] == 2
    assert "title" in body["result"]
    assert body["balance"] == 48
