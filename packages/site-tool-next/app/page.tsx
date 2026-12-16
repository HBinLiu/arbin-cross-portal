"use client";

import { useEffect, useState } from "react";
import { ToolWorkbench, SITE_TOOL_CONFIGS } from "@arbin/site-tool-ui";

export default function Page() {
  const toolKey = process.env.NEXT_PUBLIC_TOOL_ID || "humanizer";
  const config = SITE_TOOL_CONFIGS[toolKey] || SITE_TOOL_CONFIGS.humanizer;
  const baseUrl = process.env.NEXT_PUBLIC_API_BASE || "http://127.0.0.1:8000";
  const configuredId = process.env.NEXT_PUBLIC_SITE_ID || "";
  const siteSlug = process.env.NEXT_PUBLIC_SITE_SLUG || toolKey.replaceAll("_", "-");
  const marketingUrl = `http://127.0.0.1:${config.webPort}`;

  const [siteId, setSiteId] = useState(configuredId);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (configuredId && configuredId !== "REPLACE_WITH_SITE_ID") {
      setSiteId(configuredId);
      return;
    }
    fetch(`${baseUrl}/api/v1/sites/by-slug/${siteSlug}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(await res.text());
        return res.json();
      })
      .then((data: { id: string }) => setSiteId(data.id))
      .catch((e: Error) => setError(e.message || String(e)));
  }, [baseUrl, configuredId, siteSlug]);

  if (error) {
    return (
      <main style={{ padding: 48, fontFamily: "sans-serif" }}>
        <h1>Site not ready</h1>
        <p>
          Could not resolve slug <code>{siteSlug}</code>.
        </p>
        <pre>{error}</pre>
        <p>Start the API so demo sites are seeded, or set NEXT_PUBLIC_SITE_ID.</p>
      </main>
    );
  }

  if (!siteId || siteId === "REPLACE_WITH_SITE_ID") {
    return (
      <main style={{ padding: 48, fontFamily: "sans-serif" }}>
        <p>
          Resolving site <code>{siteSlug}</code>…
        </p>
      </main>
    );
  }

  return (
    <ToolWorkbench config={config} baseUrl={baseUrl} siteId={siteId} marketingUrl={marketingUrl} />
  );
}
