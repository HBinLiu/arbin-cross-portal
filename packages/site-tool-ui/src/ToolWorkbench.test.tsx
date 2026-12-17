import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SITE_TOOL_CONFIGS } from "./configs";
import { beginAuthenticatedRun, defaultRequireAuth, ToolWorkbench } from "./ToolWorkbench";

const config = SITE_TOOL_CONFIGS.humanizer;

function markup(onRequireAuth?: () => void, locale?: "en" | "zh") {
  return renderToStaticMarkup(
    createElement(ToolWorkbench, {
      config,
      baseUrl: "http://127.0.0.1:8000",
      siteId: "site-1",
      onRequireAuth,
      locale,
    }),
  );
}

describe("ToolWorkbench", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("keeps input, output, run, estimate, and copy, and drops login and locale controls", () => {
    const html = markup();

    expect(html).toContain(">Input<");
    expect(html).toContain("Paste your text here");
    expect(html).toContain(">Result<");
    expect(html).toContain(">Copy<");
    expect(html).toContain(">Humanize text<");
    expect(html).toContain("0 chars");
    expect(html).toContain("~1 credit");
    expect(html).toContain(">Try a sample<");

    expect(html).not.toContain('type="password"');
    expect(html).not.toContain("demo@example.com");
    expect(html).not.toContain("Sign in to run the tool");
    expect(html).not.toContain("New emails register automatically");
    expect(html).not.toContain('aria-label="Language"');
    expect(html).not.toContain(">中文<");
    expect(html).not.toContain(">EN<");
    expect(html).not.toContain(">Sign in<");
    expect(html).not.toContain(">Continue<");

    expect(html).toContain("Make AI drafts sound natural");
    expect(html).not.toContain("<header");
    expect(html).not.toContain(">Home<");
    expect(html).not.toContain(">Tool<");
    expect(html).not.toContain(">Credits<");
  });

  it("uses the locale prop for tool copy", () => {
    const html = markup(undefined, "zh");

    expect(html).toContain("让 AI 草稿读起来更自然");
    expect(html).toContain(">输入<");
    expect(html).toContain(">人性化改写<");
  });

  it("calls onRequireAuth when a run has no token, and skips it when a token is present", () => {
    const onRequireAuth = vi.fn();

    expect(beginAuthenticatedRun(null, onRequireAuth)).toBe(false);
    expect(onRequireAuth).toHaveBeenCalledTimes(1);

    onRequireAuth.mockClear();
    expect(beginAuthenticatedRun("", onRequireAuth)).toBe(false);
    expect(onRequireAuth).toHaveBeenCalledTimes(1);

    onRequireAuth.mockClear();
    expect(beginAuthenticatedRun("stored-token", onRequireAuth)).toBe(true);
    expect(onRequireAuth).not.toHaveBeenCalled();
  });

  it("sends the default unauthenticated run to /login?next=/tool", () => {
    const assigned: string[] = [];
    vi.stubGlobal("window", {
      location: {
        set href(value: string) {
          assigned.push(value);
        },
      },
    });

    defaultRequireAuth();

    expect(assigned).toEqual(["/login?next=%2Ftool"]);
  });
});
