"use client";

import { ToolWorkbench } from "@arbin/site-tool-ui";
import { useSiteShell } from "@/lib/site-context";

export default function ToolPage() {
  const { config, baseUrl, siteId, locale, reportBalance } = useSiteShell();
  return (
    <ToolWorkbench
      config={config}
      baseUrl={baseUrl}
      siteId={siteId}
      locale={locale}
      onBalance={reportBalance}
    />
  );
}
