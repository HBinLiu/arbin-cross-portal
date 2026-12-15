from app.models import Order, Payment, Plan, Site, SiteUser
from app.security.passwords import hash_password
from app.services.fulfillment import mark_payment_paid_and_fulfill
from app.services.ids import new_id


def test_fake_fulfillment_idempotent(db_session):
    site_id = new_id()
    user_id = new_id()
    plan_id = new_id()
    db_session.add(Site(id=site_id, slug="a", name="A", category="tool"))
    db_session.add(
        SiteUser(
            id=user_id,
            site_id=site_id,
            email="u@example.com",
            password_hash=hash_password("secret12"),
            password="secret12",
        )
    )
    db_session.add(
        Plan(id=plan_id, site_id=site_id, name="M", period="month", price_cents=1000, currency="CNY")
    )
    order = Order(
        id=new_id(),
        site_id=site_id,
        user_id=user_id,
        sku_type="subscription",
        sku_id=plan_id,
        amount_cents=1000,
        currency="CNY",
        status="pending_payment",
    )
    payment = Payment(
        id=new_id(),
        order_id=order.id,
        site_id=site_id,
        provider="fake",
        provider_ref="fake_ref_1",
        status="created",
        amount_cents=1000,
    )
    db_session.add_all([order, payment])
    db_session.commit()

    o1 = mark_payment_paid_and_fulfill(db_session, provider="fake", provider_ref="fake_ref_1", raw={"paid": True})
    db_session.commit()
    o2 = mark_payment_paid_and_fulfill(db_session, provider="fake", provider_ref="fake_ref_1", raw={"paid": True})
    db_session.commit()

    assert o1.status == "fulfilled"
    assert o2.status == "fulfilled"
    from app.models import Subscription

    subs = db_session.query(Subscription).filter(Subscription.user_id == user_id).all()
    assert len(subs) == 1