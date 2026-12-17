import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SITE_TOKEN_KEY } from "./auth";
import { completeLogin, LoginForm } from "./LoginForm";

function client(overrides?: {
  login?: (email: string, password: string) => Promise<{ access_token: string }>;
  register?: (email: string, password: string) => Promise<{ access_token: string }>;
}) {
  return {
    login: overrides?.login ?? vi.fn(async () => ({ access_token: "login-token" })),
    register: overrides?.register ?? vi.fn(async () => ({ access_token: "reg-token" })),
  };
}

describe("completeLogin", () => {
  it("stores the login token under arbin_site_token and returns a same-origin next path", async () => {
    const storage = { setItem: vi.fn() };
    const api = client({
      login: vi.fn(async () => ({ access_token: "login-token" })),
    });

    const dest = await completeLogin({
      client: api,
      email: "a@b.co",
      password: "secret12",
      next: "/account/orders",
      storage,
    });

    expect(dest).toBe("/account/orders");
    expect(api.login).toHaveBeenCalledWith("a@b.co", "secret12");
    expect(api.register).not.toHaveBeenCalled();
    expect(storage.setItem).toHaveBeenCalledWith(SITE_TOKEN_KEY, "login-token");
    expect(SITE_TOKEN_KEY).toBe("arbin_site_token");
  });

  it("registers a new email when login fails and refuses a protocol-relative next", async () => {
    const storage = { setItem: vi.fn() };
    const api = client({
      login: vi.fn(async () => {
        throw new Error("no such user");
      }),
      register: vi.fn(async () => ({ access_token: "reg-token" })),
    });

    const dest = await completeLogin({
      client: api,
      email: "new@b.co",
      password: "secret12",
      next: "//evil.example",
      storage,
    });

    expect(dest).toBe("/tool");
    expect(api.register).toHaveBeenCalledWith("new@b.co", "secret12");
    expect(storage.setItem).toHaveBeenCalledWith("arbin_site_token", "reg-token");
  });

  it("does not store a token when login and register both fail", async () => {
    const storage = { setItem: vi.fn() };
    const api = client({
      login: async () => {
        throw new Error("bad");
      },
      register: async () => {
        throw new Error("taken");
      },
    });

    await expect(
      completeLogin({
        client: api,
        email: "a@b.co",
        password: "x",
        next: "/tool",
        storage,
      }),
    ).rejects.toThrow("taken");
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it("defaults to /tool when next is missing", async () => {
    const dest = await completeLogin({
      client: client(),
      email: "a@b.co",
      password: "secret12",
      next: null,
      storage: { setItem: vi.fn() },
    });
    expect(dest).toBe("/tool");
  });
});

describe("LoginForm", () => {
  it("shows the auto-register sign-in form without a demo email", () => {
    const html = renderToStaticMarkup(
      createElement(LoginForm, {
        baseUrl: "http://127.0.0.1:8000",
        siteId: "site-1",
        locale: "en",
      }),
    );

    expect(html).toContain(">Sign in to run the tool<");
    expect(html).toContain("New emails register automatically");
    expect(html).toContain(">Email<");
    expect(html).toContain('type="email"');
    expect(html).toContain('type="password"');
    expect(html).toContain(">Continue<");
    expect(html).toContain("<form");
    expect(html).not.toContain("demo@example.com");
  });

  it("shows the Chinese sign-in copy", () => {
    const html = renderToStaticMarkup(
      createElement(LoginForm, {
        baseUrl: "http://127.0.0.1:8000",
        siteId: "site-1",
        locale: "zh",
      }),
    );

    expect(html).toContain("登录后即可使用工具");
    expect(html).toContain("新邮箱会自动注册");
    expect(html).toContain(">继续<");
  });
});
