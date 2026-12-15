export type TokenResponse = { access_token: string; token_type: string };

export type CommerceClientOptions = {
  baseUrl: string;
  siteId: string;
  getAccessToken?: () => string | null | undefined;
};

async function request<T>(
  opts: CommerceClientOptions,
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Content-Type", "application/json");
  headers.set("X-Site-Id", opts.siteId);
  const token = opts.getAccessToken?.();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const res = await fetch(`${opts.baseUrl}${path}`, { ...init, headers });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`commerce ${res.status}: ${text}`);
  }
  return res.json() as Promise<T>;
}

export function createCommerceClient(opts: CommerceClientOptions) {
  return {
    register(email: string, password: string) {
      return request<TokenResponse>(opts, `/api/v1/sites/${opts.siteId}/auth/register`, {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
    },
    login(email: string, password: string) {
      return request<TokenResponse>(opts, `/api/v1/sites/${opts.siteId}/auth/login`, {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
    },
    catalog() {
      return request<{
        plans: Array<{ id: string; name: string; period: string; price_cents: number }>;
        credit_packs: Array<{ id: string; name: string; credits: number; price_cents: number }>;
      }>(opts, `/api/v1/sites/${opts.siteId}/catalog`);
    },
    createOrder(skuType: "subscription" | "credit_pack", skuId: string) {
      return request<{
        order_id: string;
        payment_id: string;
        provider_ref: string;
        checkout: Record<string, unknown>;
      }>(opts, `/api/v1/sites/${opts.siteId}/orders`, {
        method: "POST",
        body: JSON.stringify({ sku_type: skuType, sku_id: skuId }),
      });
    },
    simulateFakePay(providerRef: string) {
      return request<{ order_id: string; status: string }>(
        opts,
        `/api/v1/payments/fake/simulate/${providerRef}`,
        { method: "POST" },
      );
    },
    wallet() {
      return request<{ balance: number }>(opts, `/api/v1/sites/${opts.siteId}/me/wallet`);
    },
  };
}