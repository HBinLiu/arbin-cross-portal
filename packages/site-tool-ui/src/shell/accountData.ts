import type { createCommerceClient } from "@arbin/commerce-sdk";

type CommerceClient = ReturnType<typeof createCommerceClient>;

export type CreditPackOffer = {
  id: string;
  name: string;
  credits: number;
  price_cents: number;
};

export type PlanOffer = {
  id: string;
  name: string;
  period: string;
  price_cents: number;
};

export type AccountOrder = {
  id: string;
  sku_type: string;
  sku_id: string;
  amount_cents: number;
  currency: string;
  status: string;
  created_at: string | null;
};

export type AccountCreditsSnapshot = {
  balance: number;
  creditPacks: CreditPackOffer[];
  plans: PlanOffer[];
};

export function formatCents(cents: number, currency?: string): string {
  const amount = (cents / 100).toFixed(2);
  return currency ? `${currency} ${amount}` : amount;
}

export async function loadAccountCredits(
  client: Pick<CommerceClient, "wallet" | "catalog">,
): Promise<AccountCreditsSnapshot> {
  const [wallet, catalog] = await Promise.all([client.wallet(), client.catalog()]);
  return {
    balance: wallet.balance,
    creditPacks: catalog.credit_packs,
    plans: catalog.plans,
  };
}

export async function purchaseWithFakePay(
  client: Pick<CommerceClient, "createOrder" | "simulateFakePay" | "wallet">,
  skuType: "subscription" | "credit_pack",
  skuId: string,
): Promise<number> {
  const order = await client.createOrder(skuType, skuId);
  await client.simulateFakePay(order.provider_ref);
  const wallet = await client.wallet();
  return wallet.balance;
}

export async function loadAccountOrders(
  client: Pick<CommerceClient, "listOrders">,
): Promise<AccountOrder[]> {
  const listed = await client.listOrders();
  return listed.items;
}

export async function loadAccountProfile(client: Pick<CommerceClient, "me">) {
  return client.me();
}
