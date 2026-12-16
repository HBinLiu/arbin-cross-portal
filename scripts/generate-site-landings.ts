/**
 * Regenerates Astro marketing landings from SITE_TOOL_CONFIGS (bilingual + locale detect).
 * Run: pnpm exec tsx scripts/generate-site-landings.ts
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SITE_TOOL_CONFIGS, type SiteToolConfig } from "../packages/site-tool-ui/src/configs.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const DIR_BY_KEY: Record<string, string> = {
  humanizer: "humanizer",
  detector: "detector",
  tone_shift: "tone-shift",
  summarizer: "summarizer",
  seo_meta: "seo-meta",
};

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function render(config: SiteToolConfig): string {
  const theme = config.theme;
  const appUrl = `http://127.0.0.1:${config.appPort}`;
  const features = config.features
    .map(
      (f) => `          <div class="feature">
            <h3 data-i18n="en">${esc(f.title.en)}</h3>
            <h3 data-i18n="zh" hidden>${esc(f.title.zh)}</h3>
            <p data-i18n="en">${esc(f.body.en)}</p>
            <p data-i18n="zh" hidden>${esc(f.body.zh)}</p>
          </div>`,
    )
    .join("\n");
  const steps = config.steps
    .map(
      (s, i) => `          <div class="step">
            <span class="n">${i + 1}</span>
            <div>
              <h3 data-i18n="en">${esc(s.title.en)}</h3>
              <h3 data-i18n="zh" hidden>${esc(s.title.zh)}</h3>
              <p data-i18n="en">${esc(s.body.en)}</p>
              <p data-i18n="zh" hidden>${esc(s.body.zh)}</p>
            </div>
          </div>`,
    )
    .join("\n");

  const titleEn = `${config.brand} — ${config.tagline.en}`;
  const titleZh = `${config.brand} — ${config.tagline.zh}`;

  return `---
const brand = ${JSON.stringify(config.brand)};
const appUrl = ${JSON.stringify(appUrl)};
const titleEn = ${JSON.stringify(titleEn)};
const descEn = ${JSON.stringify(config.description.en)};
---
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{titleEn}</title>
    <meta name="description" content={descEn} />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,650&family=IBM+Plex+Sans:wght@400;600&display=swap" rel="stylesheet" />
    <style>
      :root {
        --ink: ${theme.ink};
        --muted: ${theme.muted};
        --accent: ${theme.accent};
        --accent-soft: ${theme.accentSoft};
        --canvas: ${theme.canvas};
        --surface: ${theme.surface};
      }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        font-family: "IBM Plex Sans", "PingFang SC", "Segoe UI", sans-serif;
        color: var(--ink);
        background:
          radial-gradient(1100px 520px at 12% -8%, var(--accent-soft) 0%, transparent 55%),
          linear-gradient(180deg, var(--canvas) 0%, #fbfaf7 50%, var(--canvas) 100%);
      }
      a { color: inherit; }
      .wrap { max-width: 1080px; margin: 0 auto; padding: 0 24px; }
      .nav {
        display: flex; align-items: center; justify-content: space-between; gap: 16px;
        padding: 18px 0; position: sticky; top: 0;
        backdrop-filter: blur(10px);
        background: color-mix(in srgb, var(--canvas) 85%, white);
        border-bottom: 1px solid color-mix(in srgb, var(--ink) 8%, transparent);
        z-index: 10;
      }
      .nav-right { display: flex; align-items: center; gap: 12px; }
      .brand { display: flex; align-items: center; gap: 10px; text-decoration: none; font-family: Fraunces, Georgia, serif; font-size: 1.4rem; font-weight: 650; }
      .dot { width: 11px; height: 11px; border-radius: 3px; background: var(--accent); box-shadow: 0 0 0 4px var(--accent-soft); }
      .nav a.ghost { text-decoration: none; font-weight: 600; color: var(--muted); }
      .lang {
        display: inline-flex; border: 1px solid color-mix(in srgb, var(--ink) 12%, transparent);
        border-radius: 999px; overflow: hidden; background: var(--surface);
      }
      .lang button {
        border: 0; background: transparent; color: var(--muted);
        padding: 7px 10px; font: inherit; font-size: 12px; cursor: pointer;
      }
      .lang button[aria-pressed="true"] { background: var(--accent); color: #fff; font-weight: 600; }
      .hero { padding: 10vh 0 8vh; display: grid; gap: 28px; max-width: 760px; }
      .hero h1 {
        font-family: Fraunces, Georgia, serif;
        font-size: clamp(2.8rem, 7vw, 4.8rem);
        line-height: 0.95; letter-spacing: -0.03em; margin: 0;
      }
      .hero .brand-hero { display: block; font-size: clamp(1rem, 2vw, 1.15rem); letter-spacing: 0.08em; text-transform: uppercase; color: var(--accent); margin-bottom: 14px; font-family: "IBM Plex Sans", sans-serif; font-weight: 600; }
      .hero p { margin: 0; font-size: 1.15rem; line-height: 1.55; color: var(--muted); max-width: 38rem; }
      .cta-row { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; }
      .cta {
        display: inline-block; padding: 14px 22px; border-radius: 999px;
        background: var(--accent); color: #fff; text-decoration: none; font-weight: 600;
      }
      .cta.secondary {
        background: transparent; color: var(--ink);
        border: 1px solid color-mix(in srgb, var(--ink) 18%, transparent);
      }
      section { padding: 56px 0; }
      section h2 {
        font-family: Fraunces, Georgia, serif; font-size: 2rem; margin: 0 0 28px; letter-spacing: -0.02em;
      }
      .features { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 28px; }
      .feature h3 { margin: 0 0 8px; font-size: 1.05rem; }
      .feature p { margin: 0; color: var(--muted); line-height: 1.5; }
      .steps { display: grid; gap: 18px; }
      .step { display: grid; grid-template-columns: 42px 1fr; gap: 14px; align-items: start; }
      .n {
        width: 42px; height: 42px; border-radius: 12px; display: grid; place-items: center;
        background: var(--accent-soft); color: var(--accent); font-weight: 700;
      }
      .step h3 { margin: 0 0 4px; }
      .step p { margin: 0; color: var(--muted); }
      .band {
        margin: 24px 0 64px; padding: 36px; border-radius: 20px;
        background: linear-gradient(135deg, var(--accent-soft), color-mix(in srgb, var(--surface) 70%, var(--accent-soft)));
        display: flex; flex-wrap: wrap; gap: 18px; align-items: center; justify-content: space-between;
      }
      .band h2 { margin: 0; font-size: 1.8rem; }
      .band p { margin: 8px 0 0; color: var(--muted); max-width: 28rem; }
      footer { padding: 28px 0 48px; color: var(--muted); font-size: 0.92rem; border-top: 1px solid color-mix(in srgb, var(--ink) 8%, transparent); }
      [hidden] { display: none !important; }
    </style>
    <script is:inline>
      (function () {
        var KEY = "arbin_locale";
        var ZH_TZ = {
          "Asia/Shanghai": 1, "Asia/Hong_Kong": 1, "Asia/Macau": 1, "Asia/Taipei": 1,
          "Asia/Chongqing": 1, "Asia/Urumqi": 1, "Asia/Harbin": 1, "Asia/Kashgar": 1
        };
        var meta = {
          en: { title: ${JSON.stringify(titleEn)}, desc: ${JSON.stringify(config.description.en)} },
          zh: { title: ${JSON.stringify(titleZh)}, desc: ${JSON.stringify(config.description.zh)} }
        };
        function detect() {
          try {
            var saved = localStorage.getItem(KEY);
            if (saved === "zh" || saved === "en") return saved;
          } catch (e) {}
          var langs = [].concat(navigator.languages || [], navigator.language || "")
            .filter(Boolean).map(function (l) { return String(l).toLowerCase(); });
          if (langs.some(function (l) { return l === "zh" || l.indexOf("zh-") === 0; })) return "zh";
          try {
            var tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
            if (tz && ZH_TZ[tz]) return "zh";
          } catch (e) {}
          return "en";
        }
        function apply(locale) {
          document.documentElement.lang = locale === "zh" ? "zh-CN" : "en";
          document.querySelectorAll("[data-i18n]").forEach(function (el) {
            el.hidden = el.getAttribute("data-i18n") !== locale;
          });
          var t = document.querySelector("title");
          if (t) t.textContent = meta[locale].title;
          var d = document.querySelector('meta[name="description"]');
          if (d) d.setAttribute("content", meta[locale].desc);
          document.querySelectorAll(".lang button").forEach(function (btn) {
            btn.setAttribute("aria-pressed", btn.getAttribute("data-locale") === locale ? "true" : "false");
          });
        }
        window.__arbinSetLocale = function (locale) {
          try { localStorage.setItem(KEY, locale); } catch (e) {}
          apply(locale);
        };
        apply(detect());
      })();
    </script>
  </head>
  <body>
    <div class="wrap">
      <div class="nav">
        <a class="brand" href="/"><span class="dot"></span>{brand}</a>
        <div class="nav-right">
          <div class="lang" role="group" aria-label="Language">
            <button type="button" data-locale="zh" onclick="window.__arbinSetLocale('zh')">中文</button>
            <button type="button" data-locale="en" onclick="window.__arbinSetLocale('en')">EN</button>
          </div>
          <a class="ghost" href={appUrl}>
            <span data-i18n="en">Launch app</span>
            <span data-i18n="zh" hidden>打开工具</span>
          </a>
        </div>
      </div>

      <header class="hero">
        <div>
          <span class="brand-hero">{brand}</span>
          <h1 data-i18n="en">${esc(config.tagline.en)}</h1>
          <h1 data-i18n="zh" hidden>${esc(config.tagline.zh)}</h1>
        </div>
        <p data-i18n="en">${esc(config.description.en)}</p>
        <p data-i18n="zh" hidden>${esc(config.description.zh)}</p>
        <div class="cta-row">
          <a class="cta" href={appUrl}>
            <span data-i18n="en">${esc(config.webCtaLabel.en)}</span>
            <span data-i18n="zh" hidden>${esc(config.webCtaLabel.zh)}</span>
          </a>
          <a class="cta secondary" href="#how">
            <span data-i18n="en">See how it works</span>
            <span data-i18n="zh" hidden>了解用法</span>
          </a>
        </div>
      </header>

      <section>
        <h2 data-i18n="en">Why teams use {brand}</h2>
        <h2 data-i18n="zh" hidden>为什么选择 {brand}</h2>
        <div class="features">
${features}
        </div>
      </section>

      <section id="how">
        <h2 data-i18n="en">How it works</h2>
        <h2 data-i18n="zh" hidden>使用方式</h2>
        <div class="steps">
${steps}
        </div>
      </section>

      <div class="band">
        <div>
          <h2 data-i18n="en">Ready in one paste</h2>
          <h2 data-i18n="zh" hidden>粘贴即可开始</h2>
          <p data-i18n="en">Open the tool console, sign in, and run your first job with welcome credits.</p>
          <p data-i18n="zh" hidden>打开工具台并登录，使用欢迎积分完成第一次运行。</p>
        </div>
        <a class="cta" href={appUrl}>
          <span data-i18n="en">${esc(config.webCtaLabel.en)}</span>
          <span data-i18n="zh" hidden>${esc(config.webCtaLabel.zh)}</span>
        </a>
      </div>

      <footer>
        <div data-i18n="en">{brand} · powered by Arbin control plane · credits billed per run</div>
        <div data-i18n="zh" hidden>{brand} · 由 Arbin 中台驱动 · 按次消耗积分</div>
      </footer>
    </div>
  </body>
</html>
`;
}

for (const [key, config] of Object.entries(SITE_TOOL_CONFIGS)) {
  const dir = DIR_BY_KEY[key];
  if (!dir) throw new Error(`No site dir for config key ${key}`);
  const out = join(root, "frontend/site-apps", dir, "web/src/pages/index.astro");
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, render(config));
  console.log("wrote", out);
}
