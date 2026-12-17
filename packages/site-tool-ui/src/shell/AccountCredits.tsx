"use client";

import { useEffect, useMemo, useState } from "react";
import { createCommerceClient } from "@arbin/commerce-sdk";
import { Button } from "../components/ui/button";
import { t, UI, type Locale } from "../locale";
import { readSiteToken } from "./auth";
import {
  formatCents,
  loadAccountCredits,
  purchaseWithFakePay,
  type AccountCreditsSnapshot,
  type CreditPackOffer,
  type PlanOffer,
} from "./accountData";

export type AccountCreditsProps = {
  baseUrl: string;
  siteId: string;
  locale?: Locale;
  token?: string | null;
  onBalance?: (balance: number) => void;
};

type SkuKind = "subscription" | "credit_pack";

export function AccountCreditsPanel({
  locale,
  balance,
  creditPacks,
  plans,
  pendingId,
  onBuy,
  error,
}: {
  locale: Locale;
  balance: number;
  creditPacks: CreditPackOffer[];
  plans: PlanOffer[];
  pendingId: string | null;
  onBuy: (skuType: SkuKind, skuId: string) => void;
  error?: string | null;
}) {
  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">{t(UI.credits, locale)}</h1>
        <p>
          <span>{t(UI.balance, locale)}</span> <strong>{balance}</strong>
        </p>
        <p className="text-sm text-muted-foreground">{t(UI.oneTimeBilling, locale)}</p>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">{t(UI.creditPacks, locale)}</h2>
        <ul className="flex list-none flex-col gap-3 p-0">
          {creditPacks.map((pack) => (
            <li key={pack.id} className="flex flex-wrap items-center gap-3 rounded-lg border p-3">
              <span>{pack.name}</span>
              <span>{pack.credits}</span>
              <span>{formatCents(pack.price_cents)}</span>
              <Button
                type="button"
                disabled={pendingId === pack.id}
                onClick={() => onBuy("credit_pack", pack.id)}
              >
                {t(UI.buy, locale)}
              </Button>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">{t(UI.plans, locale)}</h2>
        <ul className="flex list-none flex-col gap-3 p-0">
          {plans.map((plan) => (
            <li key={plan.id} className="flex flex-wrap items-center gap-3 rounded-lg border p-3">
              <span>{plan.name}</span>
              <span>{plan.period}</span>
              <span>{formatCents(plan.price_cents)}</span>
              <Button
                type="button"
                disabled={pendingId === plan.id}
                onClick={() => onBuy("subscription", plan.id)}
              >
                {t(UI.buy, locale)}
              </Button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function AccountCredits({
  baseUrl,
  siteId,
  locale = "en",
  token = null,
  onBalance,
}: AccountCreditsProps) {
  const client = useMemo(
    () =>
      createCommerceClient({
        baseUrl,
        siteId,
        getAccessToken: () => (token && token.trim() ? token : readSiteToken()),
      }),
    [baseUrl, siteId, token],
  );
  const [data, setData] = useState<AccountCreditsSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadAccountCredits(client)
      .then((next) => {
        if (!cancelled) setData(next);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      cancelled = true;
    };
  }, [client]);

  async function onBuy(skuType: SkuKind, skuId: string) {
    setPendingId(skuId);
    setError(null);
    try {
      const balance = await purchaseWithFakePay(client, skuType, skuId);
      setData((prev) => (prev ? { ...prev, balance } : prev));
      onBalance?.(balance);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setPendingId(null);
    }
  }

  if (!data) {
    return <p role="status">{error ?? t(UI.loading, locale)}</p>;
  }

  return (
    <AccountCreditsPanel
      locale={locale}
      balance={data.balance}
      creditPacks={data.creditPacks}
      plans={data.plans}
      pendingId={pendingId}
      onBuy={onBuy}
      error={error}
    />
  );
}
