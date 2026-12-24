"use client";

import { useState } from "react";
import { sendJson } from "@/lib/client-fetch";
import { useAppText, withParts } from "@/components/AppText";
import DoneNote from "@/components/DoneNote";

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
      <h2 className="text-base font-semibold text-ink">{k.title}</h2>
      <p className="text-base text-sage">{on ? k.on : k.off}</p>

      {message ? <DoneNote>{message}</DoneNote> : null}

      {!on && !setup ? (
        <button type="button" className="btn-ghost" onClick={begin} disabled={busy}>
          {k.setUp}
        </button>
      ) : null}

      {setup ? (
        <form onSubmit={confirm} className="space-y-4 pt-2">
          <p className="text-base text-ink">{k.scan}</p>
          <div
            className="h-44 w-44 rounded-control border border-mist bg-white p-2 [&>svg]:h-full [&>svg]:w-full"
            role="img"
            aria-label={k.qr}
            // Rendered on the server from the otpauth link below.
            dangerouslySetInnerHTML={{ __html: setup.qr }}
          />
          <p className="text-base text-sage">
            {withParts(k.onPhone, {
              link: (
                <a
                  href={setup.uri}
                  className="font-semibold text-pine underline decoration-pine/40 decoration-1 underline-offset-[0.2em] hover:decoration-pine"
                >
                  {k.openApp}
                </a>
              ),
            })}
          </p>
          <p className="select-all break-all text-start font-mono text-base text-ink" dir="ltr">
            {setup.secret}
          </p>
          <div className="grid gap-4 sm:max-w-md sm:grid-cols-2">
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
                className="field nums font-serif text-xl"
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
          <div className="flex flex-wrap gap-3">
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
        <details>
          <summary className="inline-flex min-h-[44px] cursor-pointer list-none items-center text-label font-semibold text-sage underline decoration-sage/40 decoration-1 underline-offset-[0.25em] hover:text-ink [&::-webkit-details-marker]:hidden">
            {k.turnOff}
          </summary>
          <form onSubmit={turnOff} className="mt-3 grid gap-4 sm:max-w-md sm:grid-cols-2">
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
        <p className="text-base text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
