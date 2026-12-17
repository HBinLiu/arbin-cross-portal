"use client";

import { useEffect, useMemo, useState } from "react";
import { createCommerceClient } from "@arbin/commerce-sdk";
import { Button } from "../components/ui/button";
import { t, UI, type Locale } from "../locale";
import { readSiteToken, SITE_TOKEN_KEY } from "./auth";
import { loadAccountProfile } from "./accountData";

export type AccountProfileProps = {
  baseUrl: string;
  siteId: string;
  locale?: Locale;
  token?: string | null;
};

export function logoutAndReturnHome(storage: { removeItem(key: string): void } = localStorage): string {
  storage.removeItem(SITE_TOKEN_KEY);
  return "/";
}

export function AccountProfilePanel({
  locale,
  email,
  onLogout,
}: {
  locale: Locale;
  email: string;
  onLogout: () => void;
}) {
  return (
    <section className="flex flex-col items-start gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">{t(UI.profileNav, locale)}</h1>
      <p>{email}</p>
      <Button type="button" variant="outline" onClick={onLogout}>
        {t(UI.logout, locale)}
      </Button>
    </section>
  );
}

export function AccountProfile({ baseUrl, siteId, locale = "en", token = null }: AccountProfileProps) {
  const client = useMemo(
    () =>
      createCommerceClient({
        baseUrl,
        siteId,
        getAccessToken: () => (token && token.trim() ? token : readSiteToken()),
      }),
    [baseUrl, siteId, token],
  );
  const [email, setEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadAccountProfile(client)
      .then((me) => {
        if (!cancelled) setEmail(me.email);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      cancelled = true;
    };
  }, [client]);

  function onLogout() {
    window.location.href = logoutAndReturnHome();
  }

  if (!email) {
    return <p role="status">{error ?? t(UI.loading, locale)}</p>;
  }

  return <AccountProfilePanel locale={locale} email={email} onLogout={onLogout} />;
}
