import { describe, expect, it } from "vitest";
import { buildLoginHref } from "./auth";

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
