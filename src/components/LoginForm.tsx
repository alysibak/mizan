"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { safeNextPath } from "@/lib/redirect";
import { inAccountLanguage, OFFLINE } from "@/lib/client-fetch";
import GoogleButton, { OrEmail } from "@/components/GoogleButton";
import PasswordField from "@/components/PasswordField";
import { useAppText, withParts } from "@/components/AppText";
import type { AppMessages } from "@/i18n/app/en";

/** Why a sign-in with Google came back here instead of signing in. */
function googleTrouble(reason: string | null, t: AppMessages): string | null {
  if (reason === "failed") return t.login.googleFailed;
  if (reason === "taken") return t.login.googleTaken;
  if (reason === "busy") return t.login.googleBusy;
  return null;
}

/** `google`: this server offers "Continue with Google". */
export default function LoginForm({ google = false }: { google?: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const { t } = useAppText();
  const next = safeNextPath(params.get("next"));
  const [error, setError] = useState<string | null>(null);
  // Why Google sent them back, shown above everything else on the page.
  const [googleReason] = useState<string | null>(() => params.get("google"));
  const trouble = googleTrouble(googleReason, t);
  const [busy, setBusy] = useState(false);
  // Set once the password (or Google) is right and the account has two-step
  // sign-in. Google's way back carries it in the address.
  const [ticket, setTicket] = useState<string | null>(() => params.get("ticket"));
  const justReset = params.get("reset") === "1";

  // Keep the ticket out of the address bar and history once it is read.
  useEffect(() => {
    if (params.get("ticket") || params.get("google")) {
      const url = new URL(window.location.href);
      url.searchParams.delete("ticket");
      url.searchParams.delete("google");
      window.history.replaceState(null, "", url);
    }
  }, [params]);

  async function onCode(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const form = new FormData(e.currentTarget);
    const res = await fetch("/api/auth/login/two-factor", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticket, code: form.get("code") }),
    }).catch(() => null);
    if (!res) {
      setError(inAccountLanguage(OFFLINE));
      setBusy(false);
      return;
    }
    if (res.ok) {
      router.push(next);
      router.refresh();
      return;
    }
    const data = await res.json().catch(() => ({}));
    setError(data.error ? inAccountLanguage(data.error) : t.login.failed);
    setBusy(false);
    // An expired ticket means starting over from the password.
    if (data.restart) setTicket(null);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const form = new FormData(e.currentTarget);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: form.get("email"),
        password: form.get("password"),
      }),
    }).catch(() => null);
    if (!res) {
      setError(inAccountLanguage(OFFLINE));
      setBusy(false);
      return;
    }
    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      if (data.twoFactor && data.ticket) {
        setTicket(data.ticket);
        setBusy(false);
        return;
      }
      router.push(next);
      router.refresh();
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error ? inAccountLanguage(data.error) : t.login.failed);
      setBusy(false);
    }
  }

  if (ticket) {
    return (
      <form onSubmit={onCode} className="mt-8 space-y-4">
        <div>
          <label className="label mb-1.5" htmlFor="code">
            {t.login.code}
          </label>
          <input
            id="code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9 ]{6,7}"
            maxLength={7}
            required
            autoFocus
            className="field nums text-lg tracking-widest"
          />
        </div>
        {error && (
          <p
            className="rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger"
            role="alert"
          >
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className="btn-primary w-full py-2.5">
          {busy ? t.login.checking : t.login.signIn}
        </button>
        <p className="text-sm text-sage">
          {withParts(t.login.lostPhone, {
            link: (
              <Link href="/forgot" className="text-pine underline-offset-2 hover:underline">
                {t.login.useRecovery}
              </Link>
            ),
          })}
        </p>
      </form>
    );
  }

  return (
    <>
      {justReset ? (
        <p className="mt-6 border border-pine/30 bg-pine/5 px-3 py-2 text-sm text-ink" role="status">
          {t.login.justReset}
        </p>
      ) : null}
      {trouble ? (
        <p
          className="mt-6 rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-base text-danger"
          role="alert"
        >
          {trouble}
        </p>
      ) : null}
      {google ? (
        <div className="mt-8">
          <GoogleButton next={params.get("next")} label={t.login.google} />
          <OrEmail label={t.login.orEmail} />
        </div>
      ) : null}
      <form onSubmit={onSubmit} className={(google ? "" : "mt-8 ") + "space-y-4"}>
        <div>
          <label className="label mb-1.5" htmlFor="email">
            {t.login.email}
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            className="field"
          />
        </div>
        <div>
          <label className="label mb-1.5" htmlFor="password">
            {t.login.password}
          </label>
          <PasswordField
            id="password"
            name="password"
            autoComplete="current-password"
            required
            className="field"
          />
        </div>

        {error && (
          <p
            className="rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger"
            role="alert"
          >
            {error}
          </p>
        )}

        <button type="submit" disabled={busy} className="btn-primary w-full py-2.5">
          {busy ? t.login.signingIn : t.login.signIn}
        </button>
      </form>

      <p className="mt-4 flex flex-wrap justify-between gap-2 text-sm">
        <Link href="/forgot" className="inline-flex min-h-[44px] items-center text-pine underline-offset-2 hover:underline">
          {t.login.forgot}
        </Link>
        <Link href="/register" className="inline-flex min-h-[44px] items-center text-pine underline-offset-2 hover:underline">
          {t.login.newHere}
        </Link>
      </p>
    </>
  );
}
