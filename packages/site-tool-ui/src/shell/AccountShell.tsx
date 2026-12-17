"use client";

import { useEffect, type ReactNode } from "react";
import { t, UI, type Locale } from "../locale";
import { accountLoginHref } from "./auth";

export type AccountShellProps = {
  currentPath: string;
  token?: string | null;
  locale?: Locale;
  children?: ReactNode;
};

const LINKS = [
  { href: "/account", label: UI.profileNav },
  { href: "/account/credits", label: UI.credits },
  { href: "/account/orders", label: UI.orders },
] as const;

export function AccountShell({ token, currentPath, locale = "en", children }: AccountShellProps) {
  const redirect = accountLoginHref(token, currentPath);
  useEffect(() => {
    if (redirect) window.location.href = redirect;
  }, [redirect]);
  if (redirect) return null;

  return (
    <div className="mx-auto grid w-full max-w-5xl gap-8 px-4 py-8 md:grid-cols-[12rem_1fr]">
      <nav aria-label={t(UI.account, locale)}>
        <ul className="flex flex-col gap-2 text-sm">
          {LINKS.map((link) => {
            const current = link.href === currentPath;
            return (
              <li key={link.href}>
                <a
                  href={link.href}
                  aria-current={current ? "page" : undefined}
                  className={current ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground"}
                >
                  {t(link.label, locale)}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
      <div>{children}</div>
    </div>
  );
}
