"use client";

import { AccountOrders } from "@arbin/site-tool-ui";
import { useSiteShell } from "@/lib/site-context";

export default function AccountOrdersPage() {
  const { baseUrl, siteId, locale, token } = useSiteShell();
  return <AccountOrders baseUrl={baseUrl} siteId={siteId} locale={locale} token={token} />;
}