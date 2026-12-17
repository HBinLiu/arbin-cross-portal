"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { AccountShell, PageLoader } from "@arbin/site-tool-ui";
import { useSiteShell } from "@/lib/site-context";

export default function AccountLayout({ children }: { children: ReactNode }) {
  const { token, locale, sessionReady } = useSiteShell();
  const pathname = usePathname() || "/account";

  if (!sessionReady) return <PageLoader />;

  return (
    <AccountShell token={token} currentPath={pathname} locale={locale}>
      {children}
    </AccountShell>
  );
}
