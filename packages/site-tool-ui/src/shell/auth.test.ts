import { describe, expect, it } from "vitest";
import { buildLoginHref, resolvePostLoginPath, safeNextPath } from "./auth";

describe("buildLoginHref", () => {
  it("encodes next path", () => {
    expect(buildLoginHref("/account/orders")).toBe(
      "/login?next=%2Faccount%2Forders",
    );
  });

  it("prefixes a path that omits the leading slash", () => {
    expect(buildLoginHref("account/orders")).toBe(
      "/login?next=%2Faccount%2Forders",
    );
  });
});

describe("safeNextPath", () => {
  it("keeps a same-origin path and defaults when next is missing", () => {
    expect(safeNextPath("/tool")).toBe("/tool");
    expect(safeNextPath("/account/orders")).toBe("/account/orders");
    expect(safeNextPath("/account/credits?sku=pack")).toBe("/account/credits?sku=pack");
    expect(safeNextPath("  /tool  ")).toBe("/tool");
    expect(safeNextPath("/")).toBe("/");
    expect(safeNextPath("/foo//bar")).toBe("/foo//bar");
    expect(safeNextPath(null)).toBe("/tool");
    expect(safeNextPath(undefined)).toBe("/tool");
    expect(safeNextPath("")).toBe("/tool");
    expect(safeNextPath("   ")).toBe("/tool");
  });

  it("rejects protocol-relative, absolute, and non-path targets", () => {
    expect(safeNextPath("//evil.example")).toBe("/tool");
    expect(safeNextPath("//evil.example/path")).toBe("/tool");
    expect(safeNextPath("///evil.example")).toBe("/tool");
    expect(safeNextPath("/\\evil.example")).toBe("/tool");
    expect(safeNextPath("https://evil.example")).toBe("/tool");
    expect(safeNextPath("http://evil.example/tool")).toBe("/tool");
    expect(safeNextPath("javascript:alert(1)")).toBe("/tool");
    expect(safeNextPath("tool")).toBe("/tool");
    expect(safeNextPath("/%2F%2Fevil.example")).toBe("/tool");
    expect(safeNextPath("/%252F%252Fevil.example")).toBe("/tool");
    expect(safeNextPath("/%5Cevil.example")).toBe("/tool");
    expect(safeNextPath("/tool\n")).toBe("/tool");
  });
});

describe("resolvePostLoginPath", () => {
  it("reads next from the query and still rejects an open redirect", () => {
    expect(resolvePostLoginPath("")).toBe("/tool");
    expect(resolvePostLoginPath("?next=%2Faccount%2Forders")).toBe("/account/orders");
    expect(resolvePostLoginPath("?next=%2F%2Fevil.example")).toBe("/tool");
    expect(resolvePostLoginPath("?next=https%3A%2F%2Fevil.example")).toBe("/tool");
    expect(resolvePostLoginPath("?next=%2F%5Cevil.example")).toBe("/tool");
    expect(resolvePostLoginPath("next=/account")).toBe("/account");
  });
});
