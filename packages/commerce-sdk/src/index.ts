export type TokenResponse = { access_token: string; token_type: string };

export type CommerceClientOptions = {
  baseUrl: string;
  siteId: string;
  getAccessToken?: () => string | null | undefined;
};

export type ToolId = "humanizer" | "detector" | "tone_shift" | "summarizer" | "seo_meta";

export type SiteBrand = {
  brand_name: string;
  logo_url: string;
  favicon_url: string;
  theme: Record<string, string>;
  copy: Record<string, unknown>;
  locale_default: string;
};

export type ResolvedSite = {
  id: string;
  slug: string;
  name: string;
  category: string;
  tool_id: string;
  status: string;
  brand: SiteBrand;
  locale_default: string;
};

export async function resolveSiteByHost(
  baseUrl: string,
  host: string,
): Promise<ResolvedSite> {
  const res = await fetch(
    `${baseUrl}/api/v1/sites/resolve?host=${encodeURIComponent(host)}`,
  );
  if (!res.ok) {
    throw new Error(`commerce ${res.status}: ${await res.text()}`);
  }
  return res.json() as Promise<ResolvedSite>;
}

/** 本地开发回退；路径为 `/sites/slug/{slug}`（非 by-slug） */
export async function resolveSiteBySlug(
  baseUrl: string,
  slug: string,
): Promise<ResolvedSite> {
  const res = await fetch(`${baseUrl}/api/v1/sites/slug/${encodeURIComponent(slug)}`);
  if (!res.ok) {
    throw new Error(`commerce ${res.status}: ${await res.text()}`);
  }
  return res.json() as Promise<ResolvedSite>;
}

export type ToolRunResult = {
  tool: string;
  credits_charged: number;
  quoted_credits: number;
  pricing_reason: string;
  balance: number;
  provider: string;
  idempotency_key: string;
  result: Record<string, unknown>;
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
    me() {
      return request<{ id: string; email: string; site_id: string }>(
        opts,
        `/api/v1/sites/${opts.siteId}/me`,
      );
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
    listOrders() {
      return request<{
        items: Array<{
          id: string;
          sku_type: string;
          sku_id: string;
          amount_cents: number;
          currency: string;
          status: string;
          created_at: string | null;
        }>;
      }>(opts, `/api/v1/sites/${opts.siteId}/orders`);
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
    listTools() {
      return request<{ tools: Array<Record<string, unknown>> }>(
        opts,
        `/api/v1/sites/${opts.siteId}/tools`,
      );
    },
    quoteTool(tool: ToolId, text: string) {
      return request<{ tool: string; credits: number; reason: string }>(
        opts,
        `/api/v1/sites/${opts.siteId}/tools/${tool}/quote`,
        { method: "POST", body: JSON.stringify({ text }) },
      );
    },
    runTool(
      tool: ToolId,
      body: { text: string; options?: Record<string, unknown>; idempotency_key?: string },
    ) {
      return request<ToolRunResult>(opts, `/api/v1/sites/${opts.siteId}/tools/${tool}/run`, {
        method: "POST",
        body: JSON.stringify(body),
      });
    },
  };
}
