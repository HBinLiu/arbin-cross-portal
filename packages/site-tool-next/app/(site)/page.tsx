"use client";

import { LandingPage } from "@arbin/site-tool-ui";
import { useSiteShell } from "@/lib/site-context";

export default function HomePage() {
  const { config, locale } = useSiteShell();
  return <LandingPage config={config} locale={locale} />;
}
