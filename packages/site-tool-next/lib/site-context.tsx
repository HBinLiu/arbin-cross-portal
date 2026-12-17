"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { SiteToolConfig, Locale } from "@arbin/site-tool-ui";

export type SiteShellContextValue = {
  config: SiteToolConfig;
  baseUrl: string;
  siteId: string;
  locale: Locale;
  token: string | null;
  sessionReady: boolean;
  balance: number | null;
  email: string | null;
  reportBalance: (balance: number) => void;
};

const SiteShellContext = createContext<SiteShellContextValue | null>(null);

export function SiteShellProvider({
  value,
  children,
}: {
  value: SiteShellContextValue;
  children: ReactNode;
}) {
  return <SiteShellContext.Provider value={value}>{children}</SiteShellContext.Provider>;
}

export function useSiteShell(): SiteShellContextValue {
  const value = useContext(SiteShellContext);
  if (!value) {
    throw new Error("useSiteShell must be used inside the site layout");
  }
  return value;
}
