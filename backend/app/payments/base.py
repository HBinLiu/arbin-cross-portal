from dataclasses import dataclass
from typing import Protocol


@dataclass
class CreatePaymentResult:
    provider: str
    provider_ref: str
    checkout_payload: dict


@dataclass
class WebhookResult:
    provider_ref: str
    paid: bool
    raw: dict


class PaymentProvider(Protocol):
    name: str

    def create_payment(self, *, order_id: str, amount_cents: int, currency: str, site_id: str) -> CreatePaymentResult: ...

    def parse_webhook(self, payload: dict) -> WebhookResult: ...