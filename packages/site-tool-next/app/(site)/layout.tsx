"use client";

import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import {
  createCommerceClient,
  resolveSiteByHost,
  resolveSiteBySlug,
  type ResolvedSite,
} from "@arbin/commerce-sdk";
import {
  PageLoader,
  SITE_TOKEN_KEY,
  SITE_TOOL_CONFIGS,
  SiteHeader,
  brandThemeStyle,
  detectLocale,
  mergeConfig,
  readSiteToken,
  selectSiteResolve,
  setStoredLocale,
  type Locale,
  type SiteTheme,
} from "@arbin/site-tool-ui";
import { SiteShellProvider, type SiteShellContextValue } from "@/lib/site-context";

const ENV_TOOL = process.env.NEXT_PUBLIC_TOOL_ID || "humanizer";
const ENV_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://127.0.0.1:8000";
const ENV_HOST = process.env.NEXT_PUBLIC_SITE_HOST || "";
const ENV_SLUG = process.env.NEXT_PUBLIC_SITE_SLUG || ENV_TOOL.replaceAll("_", "-");

function readQuerySlug(): string | null {
  return new URLSearchParams(window.location.search).get("site_slug");
}

function htmlLang(locale: Locale): string {
  return locale === "zh" ? "zh-CN" : "en";
}

export default function SiteLayout({ children }: { children: ReactNode }) {
  const [site, setSite] = useState<ResolvedSite | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [locale, setLocale] = useState<Locale>("en");
  const [balance, setBalance] = useState<number | null>(null);
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    const next = detectLocale();
    setLocale(next);
    document.documentElement.lang = htmlLang(next);
    setToken(readSiteToken());
    setSessionReady(true);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const target = selectSiteResolve({
          envHost: ENV_HOST,
          storedHost: sessionStorage.getItem("arbin_site_host") || "",
          browserHost: window.location.hostname,
          querySlug: readQuerySlug(),
          envSlug: ENV_SLUG,
        });
        const data =
          target.via === "host"
            ? await resolveSiteByHost(ENV_BASE, target.host)
            : await resolveSiteBySlug(ENV_BASE, target.slug);
        if (!cancelled) setSite(data);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const toolKey = site?.tool_id || ENV_TOOL;
  const baseConfig = SITE_TOOL_CONFIGS[toolKey] || SITE_TOOL_CONFIGS.humanizer;
  const config = useMemo(
    () => (site ? mergeConfig(baseConfig, site) : baseConfig),
    [baseConfig, site],
  );

  useEffect(() => {
    if (!token || !site) {
      setBalance(null);
      setEmail(null);
      return;
    }
    let cancelled = false;
    const client = createCommerceClient({
      baseUrl: ENV_BASE,
      siteId: site.id,
      getAccessToken: () => token,
    });
    client
      .wallet()
      .then((wallet) => {
        if (!cancelled) setBalance(wallet.balance);
      })
      .catch(() => {
        if (!cancelled) setBalance(null);
      });
    client
      .me()
      .then((me) => {
        if (!cancelled) setEmail(me.email);
      })
      .catch(() => {
        if (!cancelled) setEmail(null);
      });
    return () => {
      cancelled = true;
    };
  }, [token, site]);

  function onLocale(next: Locale) {
    setStoredLocale(next);
    setLocale(next);
    document.documentElement.lang = htmlLang(next);
  }

  function onLogout() {
    try {
      localStorage.removeItem(SITE_TOKEN_KEY);
    } catch {
      /* ignore */
    }
    setToken(null);
    setEmail(null);
    setBalance(null);
    window.location.href = "/";
  }

  if (error) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-3 p-8 font-sans">
        <h1 className="text-xl font-semibold text-foreground">Site not ready</h1>
        <p className="text-sm text-muted-foreground">Could not resolve site (Host / slug).</p>
        <pre className="overflow-auto rounded-md border border-border bg-muted/40 p-3 text-xs">{error}</pre>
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

  const shell: SiteShellContextValue = {
    config,
    baseUrl: ENV_BASE,
    siteId: site.id,
    locale,
    token,
    sessionReady,
    balance,
    email,
    reportBalance: setBalance,
  };

  return (
    <SiteShellProvider value={shell}>
      <div className="min-h-screen" style={{ fontFamily: config.theme.bodyFont }}>
        <div className="sticky top-0 z-20 bg-background">
          <SiteHeader
            brandName={config.brand}
            locale={locale}
            onLocale={onLocale}
            token={token}
            balance={balance}
            email={email}
            onLogout={onLogout}
          />
        </div>
        <div style={pageTheme(config.theme)}>{children}</div>
      </div>
    </SiteShellProvider>
  );
}

function pageTheme(theme: SiteTheme): CSSProperties {
  return {
    ...brandThemeStyle(theme),
    "--background": theme.canvas,
    "--foreground": theme.ink,
    "--card": theme.surface,
    "--card-foreground": theme.ink,
    "--primary": theme.accent,
    "--primary-foreground": "#ffffff",
  } as CSSProperties;
}
