"use client";

import { AccountCredits } from "@arbin/site-tool-ui";
import { useSiteShell } from "@/lib/site-context";

export default function AccountCreditsPage() {
  const { baseUrl, siteId, locale, token, reportBalance } = useSiteShell();
  return (
    <AccountCredits
      baseUrl={baseUrl}
      siteId={siteId}
      locale={locale}
      token={token}
      onBalance={reportBalance}
    />
  );
}
