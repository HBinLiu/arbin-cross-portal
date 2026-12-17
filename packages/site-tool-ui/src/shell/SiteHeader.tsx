"use client";

import { Button } from "../components/ui/button";
import { t, UI, type Locale } from "../locale";
import { AccountMenu } from "./AccountMenu";

export type SiteHeaderProps = {
  brandName: string;
  locale: Locale;
  onLocale: (locale: Locale) => void;
  token?: string | null;
  balance?: number | null;
  email?: string | null;
  onLogout: () => void;
};

export function SiteHeader({
  brandName,
  locale,
  onLocale,
  token,
  balance,
  email,
  onLogout,
}: SiteHeaderProps) {
  const signedIn = Boolean(token);

  return (
    <header className="grid h-14 grid-cols-[1fr_auto_1fr] items-center gap-3 border-b bg-background px-4">
      <a href="/" className="justify-self-start truncate text-sm font-semibold">
        {brandName}
      </a>
      <nav className="flex items-center gap-4 text-sm sm:gap-6">
        <a href="/" className="text-foreground hover:text-foreground/80">
          {t(UI.home, locale)}
        </a>
        <a href="/tool" className="text-foreground hover:text-foreground/80">
          {t(UI.tool, locale)}
        </a>
        <a href="/account/credits" className="text-foreground hover:text-foreground/80">
          {t(UI.pricing, locale)}
        </a>
      </nav>
      <div className="flex items-center justify-self-end gap-2">
        <div className="flex items-center rounded-md border p-0.5" role="group" aria-label="Language">
          <button
            type="button"
            className={localeButtonClass(locale === "zh")}
            aria-pressed={locale === "zh"}
            onClick={() => onLocale("zh")}
          >
            中文
          </button>
          <button
            type="button"
            className={localeButtonClass(locale === "en")}
            aria-pressed={locale === "en"}
            onClick={() => onLocale("en")}
          >
            EN
          </button>
        </div>
        {signedIn ? (
          <AccountMenu email={email} balance={balance} locale={locale} onLogout={onLogout} />
        ) : (
          <Button variant="outline" size="sm" asChild>
            <a href="/login">{t(UI.signIn, locale)}</a>
          </Button>
        )}
      </div>
    </header>
  );
}

function localeButtonClass(active: boolean): string {
  const focus = "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";
  return active
    ? `rounded-sm bg-secondary px-2 py-1 text-xs font-medium text-secondary-foreground ${focus}`
    : `rounded-sm px-2 py-1 text-xs text-muted-foreground hover:text-foreground ${focus}`;
}
