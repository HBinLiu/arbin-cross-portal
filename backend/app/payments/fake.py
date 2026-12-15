import uuid

from app.payments.base import CreatePaymentResult, WebhookResult


class FakePaymentProvider:
    name = "fake"

    def create_payment(self, *, order_id: str, amount_cents: int, currency: str, site_id: str) -> CreatePaymentResult:
        ref = f"fake_{uuid.uuid4().hex}"
        return CreatePaymentResult(
            provider=self.name,
            provider_ref=ref,
            checkout_payload={
                "simulate_pay_url": f"/api/v1/payments/fake/simulate/{ref}",
                "order_id": order_id,
                "amount_cents": amount_cents,
                "currency": currency,
                "site_id": site_id,
            },
        )

    def parse_webhook(self, payload: dict) -> WebhookResult:
        return WebhookResult(
            provider_ref=str(payload["provider_ref"]),
            paid=bool(payload.get("paid", True)),
            raw=payload,
        )


def get_payment_provider() -> FakePaymentProvider:
    # PSP deferred — only fake for now
    return FakePaymentProvider()