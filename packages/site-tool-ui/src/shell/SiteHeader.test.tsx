import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "../components/ui/dropdown-menu";
import { AccountMenu, buildLoginHref, SiteHeader } from "../index";
import { AccountMenuPanel, type AccountMenuProps } from "./AccountMenu";

function markup(node: ReactElement): string {
  return renderToStaticMarkup(node);
}

function panelMarkup(props: AccountMenuProps): string {
  return markup(
    createElement(
      DropdownMenu,
      { open: true },
      createElement(DropdownMenuTrigger, null, "Account"),
      createElement(DropdownMenuContent, null, createElement(AccountMenuPanel, props)),
    ),
  );
}

const noop = () => {};

describe("SiteHeader", () => {
  it("links the brand, home, tool, and pricing, and offers sign-in when logged out", () => {
    const html = markup(
      createElement(SiteHeader, {
        brandName: "Humanizer",
        locale: "en",
        onLocale: noop,
        token: null,
        onLogout: noop,
      }),
    );

    expect(html).toContain(">Humanizer<");
    expect(html).toContain('href="/"');
    expect(html).toContain(">Home<");
    expect(html).toContain('href="/tool"');
    expect(html).toContain(">Tool<");
    expect(html).toContain('href="/account/credits"');
    expect(html).toContain(">Pricing<");
    expect(html).toContain('href="/login"');
    expect(html).toContain(">Sign in<");
    expect(html).toContain(">中文<");
    expect(html).toContain(">EN<");
    expect(html).toContain('aria-pressed="true"');
    expect(html).not.toContain("member@example.com");
  });

  it("uses Chinese navigation and sign-in labels", () => {
    const html = markup(
      createElement(SiteHeader, {
        brandName: "Humanizer",
        locale: "zh",
        onLocale: noop,
        onLogout: noop,
      }),
    );

    expect(html).toContain(">首页<");
    expect(html).toContain(">工具<");
    expect(html).toContain(">定价<");
    expect(html).toContain(">登录<");
    expect(html).toContain('href="/login"');
  });

  it("treats an empty token as logged out", () => {
    const html = markup(
      createElement(SiteHeader, {
        brandName: "Humanizer",
        locale: "en",
        onLocale: noop,
        token: "",
        email: "member@example.com",
        onLogout: noop,
      }),
    );

    expect(html).toContain('href="/login"');
    expect(html).not.toContain("member@example.com");
  });

  it("renders the account menu instead of sign-in when a token is present", () => {
    const html = markup(
      createElement(SiteHeader, {
        brandName: "Humanizer",
        locale: "en",
        onLocale: noop,
        token: "session-token",
        email: "member@example.com",
        balance: 42,
        onLogout: noop,
      }),
    );

    expect(html).not.toContain('href="/login"');
    expect(html).toContain("member@example.com");
    expect(html).toContain(">Home<");
    expect(html).toContain('href="/tool"');
  });
});

describe("AccountMenuPanel", () => {
  it("shows email, balance, account links, and logout in English", () => {
    const html = panelMarkup({
      email: "member@example.com",
      balance: 42,
      locale: "en",
      onLogout: noop,
    });

    expect(html).toContain("member@example.com");
    expect(html).toContain(">Credits<");
    expect(html).toContain(">42<");
    expect(html).toContain('href="/account/credits"');
    expect(html).toContain(">Get credits<");
    expect(html).toContain('href="/account"');
    expect(html).toContain(">Profile<");
    expect(html).toContain('href="/account/orders"');
    expect(html).toContain(">Orders<");
    expect(html).toContain(">Log out<");
    expect(html).not.toContain('href="/login"');
  });

  it("uses Chinese labels and a dash when balance is unknown", () => {
    const html = panelMarkup({
      email: "member@example.com",
      balance: null,
      locale: "zh",
      onLogout: noop,
    });

    expect(html).toContain(">积分<");
    expect(html).toContain(">—<");
    expect(html).toContain(">获取积分<");
    expect(html).toContain(">账号<");
    expect(html).toContain(">订单<");
    expect(html).toContain(">退出<");
  });

  it("shows a zero balance instead of an empty placeholder", () => {
    const html = panelMarkup({
      email: "member@example.com",
      balance: 0,
      locale: "en",
      onLogout: noop,
    });

    expect(html).toContain(">0<");
    expect(html).not.toContain(">—<");
  });
});

describe("site-tool-ui shell exports", () => {
  it("exports SiteHeader, AccountMenu, and buildLoginHref", () => {
    expect(typeof SiteHeader).toBe("function");
    expect(typeof AccountMenu).toBe("function");
    expect(buildLoginHref("/tool")).toBe("/login?next=%2Ftool");
  });
});
