"use client";

import { Button } from "../components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../components/ui/dropdown-menu";
import { t, UI, type Locale } from "../locale";

export type AccountMenuProps = {
  email?: string | null;
  balance?: number | null;
  locale: Locale;
  onLogout: () => void;
};

export function AccountMenuPanel({ email, balance, locale, onLogout }: AccountMenuProps) {
  const credits = typeof balance === "number" ? balance : "—";

  return (
    <>
      {email ? <DropdownMenuLabel>{email}</DropdownMenuLabel> : null}
      <DropdownMenuLabel className="flex items-center justify-between gap-4 font-normal text-muted-foreground">
        <span>{t(UI.credits, locale)}</span>
        <strong className="font-medium text-foreground">{credits}</strong>
      </DropdownMenuLabel>
      <DropdownMenuSeparator />
      <DropdownMenuItem asChild>
        <a href="/account/credits">{t(UI.getCredits, locale)}</a>
      </DropdownMenuItem>
      <DropdownMenuItem asChild>
        <a href="/account">{t(UI.profile, locale)}</a>
      </DropdownMenuItem>
      <DropdownMenuItem asChild>
        <a href="/account/orders">{t(UI.orders, locale)}</a>
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem onSelect={onLogout}>{t(UI.logout, locale)}</DropdownMenuItem>
    </>
  );
}

export function AccountMenu({ email, locale, ...rest }: AccountMenuProps) {
  const label = email ? `${t(UI.account, locale)} ${email}` : t(UI.account, locale);
  const initial = (email?.trim()?.[0] || "?").toUpperCase();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="rounded-full"
          aria-label={label}
        >
          {initial}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <AccountMenuPanel email={email} locale={locale} {...rest} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
