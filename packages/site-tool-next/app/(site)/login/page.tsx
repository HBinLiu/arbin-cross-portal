"use client";

import { LoginForm } from "@arbin/site-tool-ui";
import { useSiteShell } from "@/lib/site-context";

export default function LoginPage() {
  const { baseUrl, siteId, locale } = useSiteShell();
  return <LoginForm baseUrl={baseUrl} siteId={siteId} locale={locale} />;
}
