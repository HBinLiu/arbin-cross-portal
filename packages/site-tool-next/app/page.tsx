"use client";

import { useEffect, useMemo, useState } from "react";
import {
  resolveSiteByHost,
  resolveSiteBySlug,
  type ResolvedSite,
} from "@arbin/commerce-sdk";
import {
  PageLoader,
  SITE_TOOL_CONFIGS,
  ToolWorkbench,
  type SiteToolConfig,
} from "@arbin/site-tool-ui";

function mergeConfig(base: SiteToolConfig, site: ResolvedSite): SiteToolConfig {
  const brand = site.brand;
  const theme = { ...base.theme, ...(brand.theme || {}) };
  const tagline =
    (brand.copy?.tagline as { en?: string; zh?: string } | undefined) || base.tagline;
  const description =
    (brand.copy?.description as { en?: string; zh?: string } | undefined) || base.description;
  return {
    ...base,
    brand: brand.brand_name || base.brand,
    tagline: {
      en: tagline.en || base.tagline.en,
      zh: tagline.zh || base.tagline.zh,
    },
    description: {
      en: description.en || base.description.en,
      zh: description.zh || base.description.zh,
    },
    theme: {
      accent: theme.accent || base.theme.accent,
      accentSoft: theme.accentSoft || base.theme.accentSoft,
      ink: theme.ink || base.theme.ink,
      muted: theme.muted || base.theme.muted,
      surface: theme.surface || base.theme.surface,
      canvas: theme.canvas || base.theme.canvas,
      displayFont: theme.displayFont || base.theme.displayFont,
      bodyFont: theme.bodyFont || base.theme.bodyFont,
    },
  };
}

function readQuerySlug(): string | null {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get("site_slug");
}

export default function Page() {
  const envTool = process.env.NEXT_PUBLIC_TOOL_ID || "humanizer";
  const baseUrl = process.env.NEXT_PUBLIC_API_BASE || "http://127.0.0.1:8000";
  const envHost = process.env.NEXT_PUBLIC_SITE_HOST || "";
  const envSlug = process.env.NEXT_PUBLIC_SITE_SLUG || envTool.replaceAll("_", "-");

  const [site, setSite] = useState<ResolvedSite | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const qSlug = readQuerySlug();
        const headerHost =
          typeof window !== "undefined"
            ? sessionStorage.getItem("arbin_site_host") || ""
            : "";
        const browserHost =
          typeof window !== "undefined" ? window.location.hostname : "";

        const hostCandidate =
          envHost.trim() ||
          headerHost.trim() ||
          (browserHost && browserHost !== "localhost" && browserHost !== "127.0.0.1"
            ? browserHost
            : "");

        if (hostCandidate) {
          const data = await resolveSiteByHost(baseUrl, hostCandidate);
          if (!cancelled) setSite(data);
          return;
        }

        const slug = qSlug || envSlug;
        const data = await resolveSiteBySlug(baseUrl, slug);
        if (!cancelled) setSite(data);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [baseUrl, envHost, envSlug]);

  const toolKey = site?.tool_id || envTool;
  const baseConfig = SITE_TOOL_CONFIGS[toolKey] || SITE_TOOL_CONFIGS.humanizer;
  const config = useMemo(
    () => (site ? mergeConfig(baseConfig, site) : baseConfig),
    [baseConfig, site],
  );

  if (error) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-3 p-8 font-sans">
        <h1 className="text-xl font-semibold text-foreground">Site not ready</h1>
        <p className="text-sm text-muted-foreground">Could not resolve site (Host / slug).</p>
        <pre className="overflow-auto rounded-md border border-border bg-muted/40 p-3 text-xs">
          {error}
        </pre>
        <p className="text-sm text-muted-foreground">
          Use a bound domain, <code className="text-foreground">?site_slug=…</code>, or set{" "}
          <code className="text-foreground">NEXT_PUBLIC_SITE_SLUG</code>.
        </p>
      </main>
    );
  }

  if (!site) {
    return <PageLoader />;
  }

  return <ToolWorkbench config={config} baseUrl={baseUrl} siteId={site.id} />;
}
