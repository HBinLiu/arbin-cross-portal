"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { createCommerceClient, type ToolId } from "@arbin/commerce-sdk";
import { Button } from "./components/ui/button";
import { Input } from "./components/ui/input";
import { Textarea } from "./components/ui/textarea";
import type { SiteToolConfig } from "./configs";
import { UI, detectLocale, setStoredLocale, t, type Locale } from "./locale";


const TOKEN_KEY = "arbin_site_token";

export type ToolWorkbenchProps = {
  config: SiteToolConfig;
  baseUrl: string;
  siteId: string;
  marketingUrl?: string;
};

export function ToolWorkbench({ config, baseUrl, siteId, marketingUrl }: ToolWorkbenchProps) {
  const theme = config.theme;
  const [locale, setLocale] = useState<Locale>(() =>
    typeof window !== "undefined" ? detectLocale() : "en",
  );
  const [email, setEmail] = useState("demo@example.com");
  const [password, setPassword] = useState("secret12");
  const [token, setToken] = useState<string | null>(() =>
    typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null,
  );
  const [showAuth, setShowAuth] = useState(false);
  const [text, setText] = useState("");
  const [tone, setTone] = useState(config.tones?.[0] || "professional");
  const [length, setLength] = useState<"short" | "medium">(config.lengths?.[0] || "short");
  const [balance, setBalance] = useState<number | null>(null);
  const [output, setOutput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [lastCost, setLastCost] = useState<number | null>(null);

  useEffect(() => {
    const next = detectLocale();
    setLocale(next);
    document.documentElement.lang = next === "zh" ? "zh-CN" : "en";
  }, []);

  // length option labels
  const lengthLabel = (x: "short" | "medium") => t(x === "short" ? UI.short : UI.medium, locale);

  function switchLocale(next: Locale) {
    setLocale(next);
    setStoredLocale(next);
    document.documentElement.lang = next === "zh" ? "zh-CN" : "en";
  }

  const client = useMemo(
    () =>
      createCommerceClient({
        baseUrl,
        siteId,
        getAccessToken: () => token,
      }),
    [baseUrl, siteId, token],
  );

  useEffect(() => {
    if (!token) return;
    client.wallet().then((w) => setBalance(w.balance)).catch(() => {});
  }, [client, token]);

  const chars = text.trim().length;
  const estCredits =
    config.toolId === "detector" ? 1 : config.toolId === "seo_meta" ? 2 : Math.max(1, Math.ceil(Math.max(chars, 1) / 500));

  async function ensureAuth() {
    if (token) return token;
    try {
      const logged = await client.login(email, password);
      localStorage.setItem(TOKEN_KEY, logged.access_token);
      setToken(logged.access_token);
      return logged.access_token;
    } catch {
      const registered = await client.register(email, password);
      localStorage.setItem(TOKEN_KEY, registered.access_token);
      setToken(registered.access_token);
      return registered.access_token;
    }
  }

  async function onAuth() {
    setError(null);
    try {
      await ensureAuth();
      const w = await createCommerceClient({
        baseUrl,
        siteId,
        getAccessToken: () => localStorage.getItem(TOKEN_KEY),
      }).wallet();
      setBalance(w.balance);
      setShowAuth(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  async function onRun() {
    setBusy(true);
    setError(null);
    setOutput("");
    setCopied(false);
    try {
      const access = await ensureAuth();
      const live = createCommerceClient({
        baseUrl,
        siteId,
        getAccessToken: () => access,
      });
      const options: Record<string, unknown> = {};
      if (config.toolId === "tone_shift") options.tone = tone;
      if (config.toolId === "summarizer") options.length = length;
      const res = await live.runTool(config.toolId as ToolId, {
        text,
        options,
        idempotency_key: `${config.toolId}-${Date.now()}`,
      });
      setBalance(res.balance);
      setLastCost(res.credits_charged);
      setOutput(formatResult(config.toolId, res.result));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setShowAuth(true);
    } finally {
      setBusy(false);
    }
  }

  async function onCopy() {
    if (!output) return;
    await navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  const css = {
    "--accent": theme.accent,
    "--accent-soft": theme.accentSoft,
    "--ink": theme.ink,
    "--muted": theme.muted,
    "--surface": theme.surface,
    "--canvas": theme.canvas,
    "--display": theme.displayFont,
    "--body": theme.bodyFont,
  } as CSSProperties;

  const creditWord = estCredits === 1 ? t(UI.credit, locale) : t(UI.creditsUnit, locale);

  return (
    <div style={{ ...shell.page, ...css }}>
      <header style={shell.nav}>
        <div style={shell.navInner}>
          <a href={marketingUrl || "#"} style={shell.brandLink}>
            <span style={shell.brandMark} />
            <span style={shell.brandName}>{config.brand}</span>
          </a>
          <nav style={shell.navLinks}>
            <span style={shell.navActive}>{t(UI.tool, locale)}</span>
            {marketingUrl ? (
              <a href={marketingUrl} style={shell.navA}>
                {t(UI.home, locale)}
              </a>
            ) : null}
          </nav>
          <div style={shell.navRight}>
            <div style={shell.langSwitch} role="group" aria-label="Language">
              <button
                type="button"
                style={locale === "zh" ? shell.langOn : shell.langOff}
                onClick={() => switchLocale("zh")}
              >
                中文
              </button>
              <button
                type="button"
                style={locale === "en" ? shell.langOn : shell.langOff}
                onClick={() => switchLocale("en")}
              >
                EN
              </button>
            </div>
            <div style={shell.creditChip} title={t(config.billingNote, locale)}>
              <span style={shell.creditLabel}>{t(UI.credits, locale)}</span>
              <strong>{balance === null ? "—" : balance}</strong>
            </div>
            <button type="button" style={shell.ghostBtn} onClick={() => setShowAuth((v) => !v)}>
              {token ? t(UI.account, locale) : t(UI.signIn, locale)}
            </button>
          </div>
        </div>
      </header>

      {showAuth ? (
        <section style={shell.authBar}>
          <div style={shell.authInner}>
            <div>
              <strong style={{ color: "var(--ink)" }}>{t(UI.authTitle, locale)}</strong>
              <p style={shell.authHint}>{t(UI.authHint, locale)}</p>
            </div>
            <Input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t(UI.email, locale)}
            />
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t(UI.password, locale)}
            />
            <Button type="button" onClick={onAuth}>
              {t(UI.continue, locale)}
            </Button>

          </div>
        </section>
      ) : null}

      <main style={shell.main}>
        <div style={shell.intro}>
          <h1 style={shell.h1}>{t(config.tagline, locale)}</h1>
          <p style={shell.lead}>{t(config.description, locale)}</p>
        </div>

        <div style={shell.toolbar}>
          {config.tones ? (
            <label style={shell.field}>
              {t(UI.tone, locale)}
              <select style={shell.select} value={tone} onChange={(e) => setTone(e.target.value)}>
                {config.tones.map((x) => (
                  <option key={x} value={x}>
                    {UI.tones[x] ? t(UI.tones[x], locale) : x}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {config.lengths ? (
            <label style={shell.field}>
              {t(UI.length, locale)}
              <select
                style={shell.select}
                value={length}
                onChange={(e) => setLength(e.target.value as "short" | "medium")}
              >
                {config.lengths.map((x) => (
                  <option key={x} value={x}>
                    {lengthLabel(x)}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <div style={shell.meta}>
            <span>
              {chars.toLocaleString()} {t(UI.chars, locale)}
            </span>
            <span>
              ~{estCredits} {creditWord}
            </span>
            {lastCost != null ? (
              <span>
                {t(UI.lastRun, locale)} −{lastCost}
              </span>
            ) : null}
          </div>
          <Button type="button" disabled={busy || !text.trim()} onClick={onRun}>
            {busy ? t(UI.working, locale) : t(config.ctaLabel, locale)}
          </Button>
        </div>

        {config.samples.length ? (
          <div style={shell.samples}>
            <span style={shell.sampleLabel}>{t(UI.trySample, locale)}</span>
            {config.samples.map((s) => (
              <Button
                key={s.label.en}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setText(t(s.text, locale))}
              >
                {t(s.label, locale)}
              </Button>
            ))}
          </div>
        ) : null}

        <div style={shell.grid}>
          <section style={shell.panel}>
            <div style={shell.panelHead}>
              <h2 style={shell.panelTitle}>{t(UI.input, locale)}</h2>
              <Button type="button" variant="ghost" size="sm" onClick={() => setText("")} disabled={!text}>
                {t(UI.clear, locale)}
              </Button>
            </div>
            <Textarea
              className="min-h-[220px] resize-y"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={t(UI.placeholder, locale)}
            />
          </section>
          <section style={shell.panel}>
            <div style={shell.panelHead}>
              <h2 style={shell.panelTitle}>{t(UI.result, locale)}</h2>
              <Button type="button" variant="ghost" size="sm" onClick={onCopy} disabled={!output}>
                {copied ? t(UI.copied, locale) : t(UI.copy, locale)}
              </Button>
            </div>
            <div style={shell.resultBox}>
              {output ? (
                <pre style={shell.pre}>{output}</pre>
              ) : (
                <p style={shell.placeholder}>{t(UI.resultPlaceholder, locale)}</p>
              )}
            </div>
          </section>
        </div>

        {error ? <div style={shell.error}>{error}</div> : null}

        <div style={shell.footerRow}>
          <p style={shell.disclaimer}>{t(config.disclaimer, locale)}</p>
          {config.relatedCta ? (
            <a href={config.relatedCta.href} style={shell.related}>
              {t(config.relatedCta.label, locale)} →
            </a>
          ) : null}
        </div>
      </main>
    </div>
  );
}

function formatResult(tool: ToolId, result: Record<string, unknown>): string {
  if (tool === "detector" || tool === "seo_meta") {
    return JSON.stringify(result, null, 2);
  }
  return String(result.text || JSON.stringify(result, null, 2));
}

const shell: Record<string, CSSProperties> = {
  page: {
    minHeight: "100vh",
    background:
      "radial-gradient(900px 420px at 8% -10%, var(--accent-soft) 0%, transparent 55%), linear-gradient(180deg, var(--canvas) 0%, #fbfaf7 55%, var(--canvas) 100%)",
    color: "var(--ink)",
    fontFamily: "var(--body)",
  },
  nav: {
    position: "sticky",
    top: 0,
    zIndex: 20,
    backdropFilter: "blur(10px)",
    background: "color-mix(in srgb, var(--canvas) 82%, white)",
    borderBottom: "1px solid color-mix(in srgb, var(--ink) 10%, transparent)",
  },
  navInner: {
    maxWidth: 1120,
    margin: "0 auto",
    padding: "14px 20px",
    display: "flex",
    alignItems: "center",
    gap: 20,
  },
  brandLink: { display: "flex", alignItems: "center", gap: 10, textDecoration: "none", color: "inherit" },
  brandMark: {
    width: 12,
    height: 12,
    borderRadius: 3,
    background: "var(--accent)",
    boxShadow: "0 0 0 4px var(--accent-soft)",
  },
  brandName: { fontFamily: "var(--display)", fontSize: 22, fontWeight: 600, letterSpacing: "-0.02em" },
  navLinks: { display: "flex", gap: 16, marginLeft: 12, fontSize: 14 },
  navActive: { color: "var(--accent)", fontWeight: 600 },
  navA: { color: "var(--muted)", textDecoration: "none" },
  navRight: { marginLeft: "auto", display: "flex", alignItems: "center", gap: 10 },
  langSwitch: {
    display: "inline-flex",
    border: "1px solid color-mix(in srgb, var(--ink) 12%, transparent)",
    borderRadius: 999,
    overflow: "hidden",
    background: "var(--surface)",
  },
  langOn: {
    border: 0,
    background: "var(--accent)",
    color: "#fff",
    padding: "7px 10px",
    font: "inherit",
    fontSize: 12,
    fontWeight: 600,
    cursor: "pointer",
  },
  langOff: {
    border: 0,
    background: "transparent",
    color: "var(--muted)",
    padding: "7px 10px",
    font: "inherit",
    fontSize: 12,
    cursor: "pointer",
  },
  creditChip: {
    display: "flex",
    alignItems: "baseline",
    gap: 8,
    padding: "8px 12px",
    borderRadius: 999,
    background: "var(--surface)",
    border: "1px solid color-mix(in srgb, var(--ink) 12%, transparent)",
    fontSize: 14,
  },
  creditLabel: { color: "var(--muted)", fontSize: 12 },
  ghostBtn: {
    border: "1px solid color-mix(in srgb, var(--ink) 14%, transparent)",
    background: "var(--surface)",
    borderRadius: 999,
    padding: "8px 14px",
    cursor: "pointer",
    font: "inherit",
  },
  authBar: {
    borderBottom: "1px solid color-mix(in srgb, var(--ink) 10%, transparent)",
    background: "var(--accent-soft)",
  },
  authInner: {
    maxWidth: 1120,
    margin: "0 auto",
    padding: "14px 20px",
    display: "flex",
    flexWrap: "wrap",
    gap: 10,
    alignItems: "center",
  },
  authHint: { margin: "4px 0 0", color: "var(--muted)", fontSize: 13 },
  main: { maxWidth: 1120, margin: "0 auto", padding: "36px 20px 72px" },
  intro: { marginBottom: 22, maxWidth: 720 },
  h1: {
    fontFamily: "var(--display)",
    fontSize: "clamp(2rem, 4vw, 3rem)",
    lineHeight: 1.08,
    margin: "0 0 10px",
    letterSpacing: "-0.03em",
  },
  lead: { margin: 0, color: "var(--muted)", fontSize: 17, lineHeight: 1.5 },
  toolbar: {
    display: "flex",
    flexWrap: "wrap",
    gap: 12,
    alignItems: "end",
    marginBottom: 14,
  },
  field: { display: "flex", flexDirection: "column", gap: 6, fontSize: 13, color: "var(--muted)" },
  select: {
    border: "1px solid color-mix(in srgb, var(--ink) 14%, transparent)",
    borderRadius: 10,
    padding: "10px 12px",
    background: "var(--surface)",
    font: "inherit",
    color: "var(--ink)",
  },
  meta: { display: "flex", gap: 14, color: "var(--muted)", fontSize: 13, marginRight: "auto", paddingBottom: 10 },
  primaryBtn: {
    border: 0,
    borderRadius: 999,
    padding: "12px 20px",
    background: "var(--accent)",
    color: "#fff",
    fontWeight: 600,
    font: "inherit",
    cursor: "pointer",
  },
  samples: { display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginBottom: 16 },
  sampleLabel: { fontSize: 13, color: "var(--muted)", marginRight: 4 },
  sampleChip: {
    border: "1px solid color-mix(in srgb, var(--ink) 12%, transparent)",
    background: "var(--surface)",
    borderRadius: 999,
    padding: "6px 12px",
    font: "inherit",
    fontSize: 13,
    cursor: "pointer",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
    gap: 16,
  },
  panel: {
    background: "var(--surface)",
    border: "1px solid color-mix(in srgb, var(--ink) 10%, transparent)",
    borderRadius: 16,
    overflow: "hidden",
    minHeight: 420,
    display: "flex",
    flexDirection: "column",
  },
  panelHead: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "12px 16px",
    borderBottom: "1px solid color-mix(in srgb, var(--ink) 8%, transparent)",
  },
  panelTitle: { margin: 0, fontSize: 14, letterSpacing: "0.04em", textTransform: "uppercase", color: "var(--muted)" },
  textBtn: {
    border: 0,
    background: "transparent",
    color: "var(--accent)",
    font: "inherit",
    fontWeight: 600,
    cursor: "pointer",
  },
  textarea: {
    flex: 1,
    width: "100%",
    border: 0,
    resize: "none",
    padding: 16,
    font: "inherit",
    lineHeight: 1.55,
    outline: "none",
    background: "transparent",
    color: "var(--ink)",
  },
  resultBox: { flex: 1, padding: 16, overflow: "auto" },
  pre: {
    margin: 0,
    whiteSpace: "pre-wrap",
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
    fontSize: 13,
    lineHeight: 1.55,
  },
  placeholder: { margin: 0, color: "var(--muted)" },
  input: {
    border: "1px solid color-mix(in srgb, var(--ink) 14%, transparent)",
    borderRadius: 10,
    padding: "10px 12px",
    background: "var(--surface)",
    font: "inherit",
    minWidth: 180,
  },
  error: {
    marginTop: 16,
    padding: 12,
    borderRadius: 12,
    background: "#fdeceb",
    color: "#8a1f1f",
    whiteSpace: "pre-wrap",
  },
  footerRow: {
    marginTop: 28,
    display: "flex",
    flexWrap: "wrap",
    gap: 16,
    justifyContent: "space-between",
    alignItems: "start",
  },
  disclaimer: { margin: 0, maxWidth: 720, color: "var(--muted)", fontSize: 13, lineHeight: 1.5 },
  related: { color: "var(--accent)", fontWeight: 600, textDecoration: "none" },
};
