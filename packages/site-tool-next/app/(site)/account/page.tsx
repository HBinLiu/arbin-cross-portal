"use client";

import { AccountProfile } from "@arbin/site-tool-ui";
import { useSiteShell } from "@/lib/site-context";

export default function AccountPage() {
  const { baseUrl, siteId, locale, token } = useSiteShell();
  return <AccountProfile baseUrl={baseUrl} siteId={siteId} locale={locale} token={token} />;
}
