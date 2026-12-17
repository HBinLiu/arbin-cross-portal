import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AccountCredits,
  AccountOrders,
  AccountProfile,
  AccountShell,
  LoginForm,
} from "../index";
import { accountLoginHref } from "./auth";
import { AccountCreditsPanel } from "./AccountCredits";
import { loadAccountCredits, loadAccountOrders, loadAccountProfile, purchaseWithFakePay } from "./accountData";
import { AccountOrdersPanel } from "./AccountOrders";
import { AccountProfilePanel, logoutAndReturnHome } from "./AccountProfile";

describe("accountLoginHref", () => {
  it("sends a missing token to login and keeps a real token on the page", () => {
    expect(accountLoginHref(null, "/account/orders")).toBe("/login?next=%2Faccount%2Forders");
    expect(accountLoginHref("", "/account")).toBe("/login?next=%2Faccount");
    expect(accountLoginHref("   ", "/account/credits")).toBe("/login?next=%2Faccount%2Fcredits");
    expect(accountLoginHref("tok", "/account")).toBeNull();
  });
});

describe("AccountShell", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders profile, credits, and orders beside the page when a token is present", () => {
    const html = renderToStaticMarkup(
      createElement(
        AccountShell,
        { token: "tok", currentPath: "/account/credits", locale: "en" },
        "main-body",
      ),
    );

    expect(html).toContain('href="/account"');
    expect(html).toContain('href="/account/credits"');
    expect(html).toContain('href="/account/orders"');
    expect(html).toContain(">Profile<");
    expect(html).toContain(">Credits<");
    expect(html).toContain(">Orders<");
    expect(html).toContain("main-body");
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(html).toContain('href="/account/credits" aria-current="page"');
  });

  it("uses the Chinese account nav labels", () => {
    const html = renderToStaticMarkup(
      createElement(AccountShell, { token: "tok", currentPath: "/account", locale: "zh" }, "正文"),
    );

    expect(html).toContain(">资料<");
    expect(html).toContain(">积分<");
    expect(html).toContain(">订单<");
    expect(html).toContain('href="/account" aria-current="page"');
  });

  it("hides the page and redirects when the token is missing", () => {
    const assigned: string[] = [];
    vi.stubGlobal("window", {
      location: {
        set href(value: string) {
          assigned.push(value);
        },
      },
    });

    const html = renderToStaticMarkup(
      createElement(AccountShell, { token: null, currentPath: "/account/orders", locale: "en" }, "secret"),
    );

    expect(html).not.toContain("secret");
    expect(html).not.toContain('href="/account/orders"');
    expect(assigned).toEqual(["/login?next=%2Faccount%2Forders"]);
  });
});

describe("account data", () => {
  it("loads the wallet balance with packs and plans", async () => {
    const client = {
      wallet: vi.fn(async () => ({ balance: 7 })),
      catalog: vi.fn(async () => ({
        credit_packs: [{ id: "p1", name: "Starter", credits: 10, price_cents: 900 }],
        plans: [{ id: "plan1", name: "Month", period: "month", price_cents: 2000 }],
      })),
    };

    await expect(loadAccountCredits(client)).resolves.toEqual({
      balance: 7,
      creditPacks: [{ id: "p1", name: "Starter", credits: 10, price_cents: 900 }],
      plans: [{ id: "plan1", name: "Month", period: "month", price_cents: 2000 }],
    });
  });

  it("creates an order, simulates fake pay, then refreshes the balance", async () => {
    const calls: string[] = [];
    const client = {
      createOrder: vi.fn(async (skuType: string, skuId: string) => {
        calls.push(`create:${skuType}:${skuId}`);
        return { order_id: "o", payment_id: "pay", provider_ref: "fake-ref", checkout: {} };
      }),
      simulateFakePay: vi.fn(async (ref: string) => {
        calls.push(`pay:${ref}`);
        return { order_id: "o", status: "paid" };
      }),
      wallet: vi.fn(async () => {
        calls.push("wallet");
        return { balance: 17 };
      }),
    };

    await expect(purchaseWithFakePay(client, "credit_pack", "p1")).resolves.toBe(17);
    expect(calls).toEqual(["create:credit_pack:p1", "pay:fake-ref", "wallet"]);
  });

  it("passes a plan purchase through as a subscription order", async () => {
    const client = {
      createOrder: vi.fn(async () => ({
        order_id: "o",
        payment_id: "pay",
        provider_ref: "plan-ref",
        checkout: {},
      })),
      simulateFakePay: vi.fn(async () => ({ order_id: "o", status: "paid" })),
      wallet: vi.fn(async () => ({ balance: 0 })),
    };

    await purchaseWithFakePay(client, "subscription", "plan1");
    expect(client.createOrder).toHaveBeenCalledWith("subscription", "plan1");
    expect(client.simulateFakePay).toHaveBeenCalledWith("plan-ref");
  });

  it("returns the signed-in email and the site order list", async () => {
    const orders = {
      me: vi.fn(async () => ({ id: "u1", email: "member@example.com", site_id: "site-1" })),
    };
    const listed = {
      listOrders: vi.fn(async () => ({
        items: [
          {
            id: "o1",
            sku_type: "credit_pack",
            sku_id: "pack-9",
            amount_cents: 1500,
            currency: "CNY",
            status: "paid",
            created_at: "2026-12-17T00:00:00Z",
          },
        ],
      })),
    };

    await expect(loadAccountProfile(orders)).resolves.toEqual({
      id: "u1",
      email: "member@example.com",
      site_id: "site-1",
    });
    await expect(loadAccountOrders(listed)).resolves.toEqual([
      {
        id: "o1",
        sku_type: "credit_pack",
        sku_id: "pack-9",
        amount_cents: 1500,
        currency: "CNY",
        status: "paid",
        created_at: "2026-12-17T00:00:00Z",
      },
    ]);
  });
});

describe("account panels", () => {
  it("shows balance, packs, plans, and a one-time billing note", () => {
    const html = renderToStaticMarkup(
      createElement(AccountCreditsPanel, {
        locale: "en",
        balance: 0,
        creditPacks: [{ id: "p1", name: "Starter", credits: 10, price_cents: 900 }],
        plans: [{ id: "plan1", name: "Month", period: "month", price_cents: 2000 }],
        pendingId: "p1",
        onBuy: () => {},
      }),
    );

    expect(html).toContain(">Balance<");
    expect(html).toContain(">0<");
    expect(html).toContain(">Starter<");
    expect(html).toContain(">10<");
    expect(html).toContain("9.00");
    expect(html).toContain(">Credit packs<");
    expect(html).toContain(">Month<");
    expect(html).toContain(">month<");
    expect(html).toContain("20.00");
    expect(html).toContain(">Plans<");
    expect(html).toContain("does not renew automatically");
    expect(html).toContain(">Buy<");
    expect(html).toContain("disabled");
  });

  it("shows the Chinese credits copy", () => {
    const html = renderToStaticMarkup(
      createElement(AccountCreditsPanel, {
        locale: "zh",
        balance: 3,
        creditPacks: [],
        plans: [],
        pendingId: null,
        onBuy: () => {},
      }),
    );

    expect(html).toContain(">余额<");
    expect(html).toContain(">3<");
    expect(html).toContain(">积分包<");
    expect(html).toContain(">套餐<");
    expect(html).toContain("不会自动续费");
  });

  it("lists orders and an empty state", () => {
    const filled = renderToStaticMarkup(
      createElement(AccountOrdersPanel, {
        locale: "en",
        orders: [
          {
            id: "o1",
            sku_type: "credit_pack",
            sku_id: "pack-9",
            amount_cents: 1500,
            currency: "CNY",
            status: "paid",
            created_at: "2026-12-17T00:00:00Z",
          },
        ],
      }),
    );
    expect(filled).toContain(">pack-9<");
    expect(filled).toContain("CNY 15.00");
    expect(filled).toContain(">paid<");
    expect(filled).toContain(">Amount<");

    const empty = renderToStaticMarkup(
      createElement(AccountOrdersPanel, { locale: "zh", orders: [] }),
    );
    expect(empty).toContain("还没有订单");
    expect(empty).not.toContain("<table");
  });

  it("shows the member email and a logout control that clears the site token", () => {
    const html = renderToStaticMarkup(
      createElement(AccountProfilePanel, {
        locale: "en",
        email: "member@example.com",
        onLogout: () => {},
      }),
    );
    expect(html).toContain("member@example.com");
    expect(html).toContain(">Log out<");

    const storage = { removeItem: vi.fn() };
    expect(logoutAndReturnHome(storage)).toBe("/");
    expect(storage.removeItem).toHaveBeenCalledWith("arbin_site_token");
  });
});

describe("account page loading", () => {
  it("renders a loading state before account data arrives", () => {
    const props = { baseUrl: "http://127.0.0.1:8000", siteId: "site-1", locale: "en" as const, token: "tok" };
    expect(renderToStaticMarkup(createElement(AccountProfile, props))).toContain("Loading");
    expect(renderToStaticMarkup(createElement(AccountCredits, props))).toContain("Loading");
    expect(renderToStaticMarkup(createElement(AccountOrders, props))).toContain("Loading");
  });
});

describe("shell exports", () => {
  it("exports the login form and account pages", () => {
    expect(typeof LoginForm).toBe("function");
    expect(typeof AccountShell).toBe("function");
    expect(typeof AccountProfile).toBe("function");
    expect(typeof AccountCredits).toBe("function");
    expect(typeof AccountOrders).toBe("function");
  });
});
