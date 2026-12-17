"use client";

import { useEffect, useMemo, useState } from "react";
import { createCommerceClient } from "@arbin/commerce-sdk";
import { t, UI, type Locale } from "../locale";
import { readSiteToken } from "./auth";
import { formatCents, loadAccountOrders, type AccountOrder } from "./accountData";

export type AccountOrdersProps = {
  baseUrl: string;
  siteId: string;
  locale?: Locale;
  token?: string | null;
};

export function AccountOrdersPanel({
  locale,
  orders,
  error,
}: {
  locale: Locale;
  orders: AccountOrder[];
  error?: string | null;
}) {
  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">{t(UI.orders, locale)}</h1>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {orders.length === 0 ? (
        <p className="text-muted-foreground">{t(UI.noOrders, locale)}</p>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className="px-2 py-2 text-left font-medium">{t(UI.sku, locale)}</th>
              <th className="px-2 py-2 text-left font-medium">{t(UI.amount, locale)}</th>
              <th className="px-2 py-2 text-left font-medium">{t(UI.status, locale)}</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id} className="border-t">
                <td className="px-2 py-2">
                  <span>{order.sku_type}</span> <span>{order.sku_id}</span>
                </td>
                <td className="px-2 py-2">{formatCents(order.amount_cents, order.currency)}</td>
                <td className="px-2 py-2">{order.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export function AccountOrders({ baseUrl, siteId, locale = "en", token = null }: AccountOrdersProps) {
  const client = useMemo(
    () =>
      createCommerceClient({
        baseUrl,
        siteId,
        getAccessToken: () => (token && token.trim() ? token : readSiteToken()),
      }),
    [baseUrl, siteId, token],
  );
  const [orders, setOrders] = useState<AccountOrder[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadAccountOrders(client)
      .then((items) => {
        if (!cancelled) setOrders(items);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      cancelled = true;
    };
  }, [client]);

  if (!orders) {
    return <p role="status">{error ?? t(UI.loading, locale)}</p>;
  }

  return <AccountOrdersPanel locale={locale} orders={orders} error={error} />;
}
