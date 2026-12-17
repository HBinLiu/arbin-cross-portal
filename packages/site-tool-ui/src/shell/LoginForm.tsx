"use client";

import { useState, type FormEvent } from "react";
import { createCommerceClient } from "@arbin/commerce-sdk";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { t, UI, type Locale } from "../locale";
import { safeNextPath, SITE_TOKEN_KEY } from "./auth";

export type LoginFormProps = {
  baseUrl: string;
  siteId: string;
  locale?: Locale;
  next?: string | null;
};

type LoginClient = {
  login(email: string, password: string): Promise<{ access_token: string }>;
  register(email: string, password: string): Promise<{ access_token: string }>;
};

export async function completeLogin(args: {
  client: LoginClient;
  email: string;
  password: string;
  next: string | null | undefined;
  storage?: { setItem(key: string, value: string): void };
}): Promise<string> {
  let token: string;
  try {
    const logged = await args.client.login(args.email, args.password);
    token = logged.access_token;
  } catch {
    const registered = await args.client.register(args.email, args.password);
    token = registered.access_token;
  }
  const storage = args.storage ?? localStorage;
  storage.setItem(SITE_TOKEN_KEY, token);
  return safeNextPath(args.next);
}

export function LoginForm({ baseUrl, siteId, locale = "en", next }: LoginFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const client = createCommerceClient({ baseUrl, siteId });
      const raw = next !== undefined ? next : readNextQuery();
      const dest = await completeLogin({ client, email, password, next: raw });
      window.location.href = dest;
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-[60vh] max-w-md flex-col justify-center px-4 py-16">
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t(UI.authTitle, locale)}</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t(UI.authHint, locale)}</p>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="login-email">{t(UI.email, locale)}</Label>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="login-password">{t(UI.password, locale)}</Label>
          <Input
            id="login-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </div>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <Button type="submit" disabled={busy}>
          {busy ? t(UI.working, locale) : t(UI.continue, locale)}
        </Button>
      </form>
    </main>
  );
}

function readNextQuery(): string | null {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get("next");
}
