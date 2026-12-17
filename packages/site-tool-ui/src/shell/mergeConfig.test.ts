import { describe, expect, it } from "vitest";
import type { ResolvedSite } from "@arbin/commerce-sdk";
import { SITE_TOOL_CONFIGS } from "../configs";
import { brandThemeStyle, mergeConfig } from "./mergeConfig";
import { selectSiteResolve } from "./selectSiteResolve";

const base = SITE_TOOL_CONFIGS.humanizer;

function site(brand: ResolvedSite["brand"]): ResolvedSite {
  return {
    id: "site-1",
    slug: "plainly",
    name: "Plainly",
    category: "writing",
    tool_id: "humanizer",
    status: "active",
    locale_default: "en",
    brand,
  };
}

describe("mergeConfig", () => {
  it("overlays brand name, copy, and theme and keeps missing fields from the tool config", () => {
    const merged = mergeConfig(
      base,
      site({
        brand_name: "BrandCo",
        logo_url: "",
        favicon_url: "",
        locale_default: "en",
        theme: { accent: "#112233", canvas: "#abcdef" },
        copy: {
          tagline: { en: "Custom line", zh: "" },
          description: { zh: "自定义" },
        },
      }),
    );

    expect(merged.brand).toBe("BrandCo");
    expect(merged.tagline.en).toBe("Custom line");
    expect(merged.tagline.zh).toBe(base.tagline.zh);
    expect(merged.description.en).toBe(base.description.en);
    expect(merged.description.zh).toBe("自定义");
    expect(merged.theme.accent).toBe("#112233");
    expect(merged.theme.canvas).toBe("#abcdef");
    expect(merged.theme.ink).toBe(base.theme.ink);
    expect(merged.theme.displayFont).toBe(base.theme.displayFont);
    expect(merged.toolId).toBe("humanizer");
  });

  it("writes the merged theme as the workbench CSS variables", () => {
    const style = brandThemeStyle({
      ...base.theme,
      accent: "#112233",
      accentSoft: "#ddeeff",
    });

    expect(style["--brand-accent"]).toBe("#112233");
    expect(style["--accent-soft"]).toBe("#ddeeff");
    expect(style["--ink"]).toBe(base.theme.ink);
    expect(style["--brand-muted"]).toBe(base.theme.muted);
    expect(style).not.toHaveProperty("--accent");
    expect(style).not.toHaveProperty("--muted");
    expect(style["--surface"]).toBe(base.theme.surface);
    expect(style["--canvas"]).toBe(base.theme.canvas);
    expect(style["--display"]).toBe(base.theme.displayFont);
    expect(style["--body"]).toBe(base.theme.bodyFont);
  });
});

describe("selectSiteResolve", () => {
  const envSlug = "humanizer";

  it("prefers env host, then stored host, then a non-local browser host", () => {
    expect(
      selectSiteResolve({
        envHost: " env.example ",
        storedHost: "stored.example",
        browserHost: "browser.example",
        querySlug: "from-query",
        envSlug,
      }),
    ).toEqual({ via: "host", host: "env.example" });

    expect(
      selectSiteResolve({
        envHost: "  ",
        storedHost: " stored.example ",
        browserHost: "browser.example",
        querySlug: null,
        envSlug,
      }),
    ).toEqual({ via: "host", host: "stored.example" });

    expect(
      selectSiteResolve({
        envHost: "",
        storedHost: "",
        browserHost: "browser.example",
        querySlug: "ignored",
        envSlug,
      }),
    ).toEqual({ via: "host", host: "browser.example" });
  });

  it("falls back to the query slug, then the env slug, on localhost", () => {
    expect(
      selectSiteResolve({
        envHost: "",
        storedHost: "",
        browserHost: "localhost",
        querySlug: "from-query",
        envSlug,
      }),
    ).toEqual({ via: "slug", slug: "from-query" });

    expect(
      selectSiteResolve({
        browserHost: "127.0.0.1",
        querySlug: null,
        envSlug,
      }),
    ).toEqual({ via: "slug", slug: "humanizer" });

    expect(
      selectSiteResolve({
        browserHost: "",
        querySlug: "",
        envSlug: "seo-meta",
      }),
    ).toEqual({ via: "slug", slug: "seo-meta" });

    expect(
      selectSiteResolve({
        browserHost: "",
        querySlug: "  from-query  ",
        envSlug: "seo-meta",
      }),
    ).toEqual({ via: "slug", slug: "  from-query  " });
  });
});
