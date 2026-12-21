"use client";

import { useState } from "react";
import { sendJson } from "@/lib/client-fetch";
import { useAppText, withParts } from "@/components/AppText";

interface Setup {
  secret: string;
  uri: string;
  qr: string;
}

/** Two-step sign-in with an authenticator app: set up, or turn off. */
export default function TwoFactorPanel({ enabled }: { enabled: boolean }) {
  const { t } = useAppText();
  const k = t.security.twoStep;
  const [on, setOn] = useState(enabled);
  const [setup, setSetup] = useState<Setup | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function begin() {
    setBusy(true);
    setError(null);
    setMessage(null);
    const res = await sendJson<Setup>("/api/account/two-factor", "POST", undefined, k.couldNotStart);
    setBusy(false);
    if (!res.ok) return setError(res.error);
    setSetup(res.data);
  }

  async function confirm(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const form = new FormData(e.currentTarget);
    const res = await sendJson(
      "/api/account/two-factor",
      "PUT",
      { code: form.get("code"), password: form.get("password") },
      k.couldNotOn,
    );
    setBusy(false);
    if (!res.ok) return setError(res.error);
    setSetup(null);
    setOn(true);
    setMessage(k.turnedOn);
  }

  async function turnOff(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const form = new FormData(e.currentTarget);
    const res = await sendJson(
      "/api/account/two-factor",
      "DELETE",
      { password: form.get("password"), code: form.get("code") },
      k.couldNotOff,
    );
    setBusy(false);
    if (!res.ok) return setError(res.error);
    setOn(false);
    setMessage(k.turnedOff);
  }

  return (
    <div id="two-step" className="scroll-mt-20 space-y-3">
      <h3 className="font-serif text-base text-ink">{k.title}</h3>
      <p className="text-sm text-sage">{on ? k.on : k.off}</p>

      {message ? (
        <p className="border border-pine/30 bg-pine/5 px-4 py-3 text-sm text-ink" role="status">
          {message}
        </p>
      ) : null}

      {!on && !setup ? (
        <button type="button" className="btn-ghost" onClick={begin} disabled={busy}>
          {k.setUp}
        </button>
      ) : null}

      {setup ? (
        <form onSubmit={confirm} className="space-y-4 border border-mist p-4">
          <p className="text-sm text-ink">{k.scan}</p>
          <div
            className="h-44 w-44 bg-white p-1 [&>svg]:h-full [&>svg]:w-full"
            role="img"
            aria-label={k.qr}
            // Rendered on the server from the otpauth link below.
            dangerouslySetInnerHTML={{ __html: setup.qr }}
          />
          <p className="text-sm text-sage">
            {withParts(k.onPhone, {
              link: (
                <a href={setup.uri} className="text-pine hover:underline">
                  {k.openApp}
                </a>
              ),
            })}
          </p>
          <p className="select-all break-all font-mono text-sm tracking-wider text-ink" dir="ltr">
            {setup.secret}
          </p>
          <div className="grid max-w-md gap-3 sm:grid-cols-2">
            <div>
              <label className="label mb-1.5" htmlFor="totp-confirm">
                {k.code}
              </label>
              <input
                id="totp-confirm"
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9 ]{6,7}"
                maxLength={7}
                required
                className="field nums tracking-widest"
              />
            </div>
            <div>
              <label className="label mb-1.5" htmlFor="totp-confirm-password">
                {k.password}
              </label>
              <input
                id="totp-confirm-password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                className="field"
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn-primary" disabled={busy}>
              {k.turnOn}
            </button>
            <button type="button" className="btn-ghost" onClick={() => setSetup(null)}>
              {t.common.cancel}
            </button>
          </div>
        </form>
      ) : null}

      {on ? (
        <details className="text-sm">
          <summary className="cursor-pointer text-sage hover:text-ink">{k.turnOff}</summary>
          <form onSubmit={turnOff} className="mt-3 grid max-w-md gap-3 sm:grid-cols-2">
            <div>
              <label className="label mb-1.5" htmlFor="totp-off-password">
                {k.offPassword}
              </label>
              <input
                id="totp-off-password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                className="field"
              />
            </div>
            <div>
              <label className="label mb-1.5" htmlFor="totp-off-code">
                {k.offCode}
              </label>
              <input
                id="totp-off-code"
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9 ]{6,7}"
                maxLength={7}
                required
                className="field nums"
              />
            </div>
            <div className="sm:col-span-2">
              <button type="submit" className="btn-danger" disabled={busy}>
                {k.turnOffButton}
              </button>
            </div>
          </form>
        </details>
      ) : null}

      {error && (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
