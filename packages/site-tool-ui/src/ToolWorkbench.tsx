"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { createCommerceClient, type ToolId } from "@arbin/commerce-sdk";
import { Button } from "./components/ui/button";
import { Textarea } from "./components/ui/textarea";
import type { SiteToolConfig } from "./configs";
import { UI, detectLocale, t, type Locale } from "./locale";
import { buildLoginHref } from "./shell/auth";
import { brandThemeStyle } from "./shell/mergeConfig";

const TOKEN_KEY = "arbin_site_token";

/** True when a stored token can call the API. Otherwise ask the shell to sign the visitor in. */
export function beginAuthenticatedRun(token: string | null, onRequireAuth: () => void): boolean {
  if (token) return true;
  onRequireAuth();
  return false;
}

export function defaultRequireAuth() {
  window.location.href = buildLoginHref("/tool");
}

export type ToolWorkbenchProps = {
  config: SiteToolConfig;
  baseUrl: string;
  siteId: string;
  locale?: Locale;
  onRequireAuth?: () => void;
  onBalance?: (balance: number) => void;
};

export function ToolWorkbench({
  config,
  baseUrl,
  siteId,
  locale: localeProp,
  onRequireAuth = defaultRequireAuth,
  onBalance,
}: ToolWorkbenchProps) {
  const [detectedLocale, setDetectedLocale] = useState<Locale>(() =>
    typeof window !== "undefined" ? detectLocale() : "en",
  );
  const locale = localeProp ?? detectedLocale;
  const [token] = useState<string | null>(() =>
    typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null,
  );
  const [text, setText] = useState("");
  const [tone, setTone] = useState(config.tones?.[0] || "professional");
  const [length, setLength] = useState<"short" | "medium">(config.lengths?.[0] || "short");
  const [output, setOutput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [lastCost, setLastCost] = useState<number | null>(null);

  useEffect(() => {
    const next = localeProp ?? detectLocale();
    if (!localeProp) setDetectedLocale(next);
    document.documentElement.lang = next === "zh" ? "zh-CN" : "en";
  }, [localeProp]);

  // length option labels
  const lengthLabel = (x: "short" | "medium") => t(x === "short" ? UI.short : UI.medium, locale);

  const client = useMemo(
    () =>
      createCommerceClient({
        baseUrl,
        siteId,
        getAccessToken: () => token,
      }),
    [baseUrl, siteId, token],
  );

  const chars = text.trim().length;
  const estCredits =
    config.toolId === "detector" ? 1 : config.toolId === "seo_meta" ? 2 : Math.max(1, Math.ceil(Math.max(chars, 1) / 500));

  async function onRun() {
    if (!beginAuthenticatedRun(token, onRequireAuth)) return;
    setBusy(true);
    setError(null);
    setOutput("");
    setCopied(false);
    try {
      const options: Record<string, unknown> = {};
      if (config.toolId === "tone_shift") options.tone = tone;
      if (config.toolId === "summarizer") options.length = length;
      const res = await client.runTool(config.toolId as ToolId, {
        text,
        options,
        idempotency_key: `${config.toolId}-${Date.now()}`,
      });
      onBalance?.(res.balance);
      setLastCost(res.credits_charged);
      setOutput(formatResult(config.toolId, res.result));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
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

  const creditWord = estCredits === 1 ? t(UI.credit, locale) : t(UI.creditsUnit, locale);

  return (
    <div style={{ ...shell.page, ...brandThemeStyle(config.theme) }}>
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
  main: { maxWidth: 1120, margin: "0 auto", padding: "36px 20px 72px" },
  intro: { marginBottom: 22, maxWidth: 720 },
  h1: {
    fontFamily: "var(--display)",
    fontSize: "clamp(2rem, 4vw, 3rem)",
    lineHeight: 1.08,
    margin: "0 0 10px",
    letterSpacing: "-0.03em",
  },
  lead: { margin: 0, color: "var(--brand-muted)", fontSize: 17, lineHeight: 1.5 },
  toolbar: {
    display: "flex",
    flexWrap: "wrap",
    gap: 12,
    alignItems: "end",
    marginBottom: 14,
  },
  field: { display: "flex", flexDirection: "column", gap: 6, fontSize: 13, color: "var(--brand-muted)" },
  select: {
    border: "1px solid color-mix(in srgb, var(--ink) 14%, transparent)",
    borderRadius: 10,
    padding: "10px 12px",
    background: "var(--surface)",
    font: "inherit",
    color: "var(--ink)",
  },
  meta: { display: "flex", gap: 14, color: "var(--brand-muted)", fontSize: 13, marginRight: "auto", paddingBottom: 10 },
  primaryBtn: {
    border: 0,
    borderRadius: 999,
    padding: "12px 20px",
    background: "var(--brand-accent)",
    color: "#fff",
    fontWeight: 600,
    font: "inherit",
    cursor: "pointer",
  },
  samples: { display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginBottom: 16 },
  sampleLabel: { fontSize: 13, color: "var(--brand-muted)", marginRight: 4 },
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
  panelTitle: { margin: 0, fontSize: 14, letterSpacing: "0.04em", textTransform: "uppercase", color: "var(--brand-muted)" },
  textBtn: {
    border: 0,
    background: "transparent",
    color: "var(--brand-accent)",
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
  placeholder: { margin: 0, color: "var(--brand-muted)" },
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
  disclaimer: { margin: 0, maxWidth: 720, color: "var(--brand-muted)", fontSize: 13, lineHeight: 1.5 },
  related: { color: "var(--brand-accent)", fontWeight: 600, textDecoration: "none" },
};
