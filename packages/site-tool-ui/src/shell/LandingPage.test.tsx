import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SITE_TOOL_CONFIGS } from "../configs";
import { LandingPage } from "../index";

function markup(node: ReactElement): string {
  return renderToStaticMarkup(node);
}

describe("LandingPage", () => {
  it("tells the humanizer story in English and sends both CTAs to /tool", () => {
    const html = markup(
      createElement(LandingPage, { config: SITE_TOOL_CONFIGS.humanizer, locale: "en" }),
    );

    const brand = html.indexOf(">PlainlyWrite<");
    const promise = html.indexOf(">Make AI drafts sound natural<");
    const support = html.indexOf("Sign in on this site, spend credits per run");
    const pains = html.indexOf(">What gets in the way<");
    const how = html.indexOf(">How it works<");
    const trust = html.indexOf(">Credits, account, and billing<");
    const close = html.indexOf(">Ready in one paste<");

    expect(brand).toBeGreaterThanOrEqual(0);
    expect(promise).toBeGreaterThan(brand);
    expect(support).toBeGreaterThan(promise);
    expect(pains).toBeGreaterThan(support);
    expect(how).toBeGreaterThan(pains);
    expect(trust).toBeGreaterThan(how);
    expect(close).toBeGreaterThan(trust);

    expect(html).toContain("without promising detector bypass");
    expect(html).toContain("Drafts that share one voice");
    expect(html).toContain("Synonym swaps that blur the point");
    expect(html).toContain("does not claim to evade AI detectors");
    expect(html).toContain(">Paste<");
    expect(html).toContain(">Run<");
    expect(html).toContain(">Ship<");
    expect(html).toContain(">Credits you can see<");
    expect(html).toContain("1 credit per 500 characters (minimum 1).");
    expect(html).toContain(">An account for this site<");
    expect(html).toContain("no cross-site sign-in");
    expect(html).toContain(">No automatic renewal<");
    expect(html).toContain("do not charge you again");
    expect(html).toContain("Open the tool console, sign in");

    const tryIt = html.match(/href="\/tool"/g) ?? [];
    expect(tryIt).toHaveLength(2);
    expect(html).toContain(">Try it<");
    expect(html).not.toContain("<form");
    expect(html).not.toContain("<textarea");
    expect(html).not.toContain("<input");
    expect(html.toLowerCase()).not.toContain("undetectable");
    expect(html.toLowerCase()).not.toContain("renews automatically");
  });

  it("renders the same humanizer story in Chinese", () => {
    const html = markup(
      createElement(LandingPage, { config: SITE_TOOL_CONFIGS.humanizer, locale: "zh" }),
    );

    expect(html).toContain(">PlainlyWrite<");
    expect(html).toContain(">让 AI 草稿读起来更自然<");
    expect(html).toContain("不承诺「过检测」");
    expect(html).toContain(">常见卡点<");
    expect(html).toContain("草稿都是同一种腔调");
    expect(html).toContain("不宣称可规避 AI 检测");
    expect(html).toContain(">使用方式<");
    expect(html).toContain(">粘贴<");
    expect(html).toContain(">运行<");
    expect(html).toContain(">发布<");
    expect(html).toContain(">积分、账号与计费<");
    expect(html).toContain(">不会自动续费<");
    expect(html).toContain("不会再次扣款");
    expect(html).toContain("没有跨站登录");
    expect(html).toContain(">试一试<");
    expect(html).toContain('href="/tool"');
    expect(html).not.toContain(">Try it<");
    expect(html).not.toContain("<form");
  });

  it("falls back to generic pains for other tools and keeps that tool's steps", () => {
    const html = markup(
      createElement(LandingPage, { config: SITE_TOOL_CONFIGS.detector, locale: "en" }),
    );

    expect(html).toContain(">SignalCheck<");
    expect(html).toContain(">A clear signal for AI-looking prose<");
    expect(html).toContain(">The first screen should explain the job<");
    expect(html).not.toContain("Drafts that share one voice");
    expect(html).toContain(">Paste<");
    expect(html).toContain(">Scan<");
    expect(html).toContain(">Next step<");
    expect(html).toContain("1 credit per scan.");
    expect(html).toContain(">No automatic renewal<");
    expect(html).toContain("Heuristic only.");
    expect(html.match(/href="\/tool"/g)).toHaveLength(2);
    expect(html).not.toContain("<textarea");
  });

  it("shows three steps when the tool config has fewer or more", () => {
    const base = SITE_TOOL_CONFIGS.summarizer;
    const short = markup(
      createElement(LandingPage, {
        config: { ...base, steps: base.steps.slice(0, 1) },
        locale: "en",
      }),
    );

    expect(short).toContain(">Paste<");
    expect(short).toContain(">Sign in to run<");
    expect(short).toContain(">Copy the result<");
    expect(short).not.toContain(">Pick length<");

    const long = markup(
      createElement(LandingPage, {
        config: {
          ...base,
          steps: [
            ...base.steps,
            { title: { en: "Fourth step", zh: "第四步" }, body: { en: "Unused.", zh: "不使用。" } },
          ],
        },
        locale: "zh",
      }),
    );

    expect(long).toContain(">粘贴<");
    expect(long).toContain(">选长度<");
    expect(long).toContain(">阅读<");
    expect(long).not.toContain("第四步");
    expect(long).toContain(">不会自动续费<");
  });
});
