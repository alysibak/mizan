"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-fetch";
import { useAppText } from "@/components/AppText";
import { AccountFrame } from "@/components/AccountLanguage";
import DoneNote from "@/components/DoneNote";
import { QUIET_LINK } from "@/components/quiet-link";

/** `emailLinks`: this server can email a reset link to a confirmed address. */
export default function ForgotForm({ emailLinks }: { emailLinks: boolean }) {
  const router = useRouter();
  const { t } = useAppText();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [linkSent, setLinkSent] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [linkBusy, setLinkBusy] = useState(false);

  async function requestLink(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLinkError(null);
    setLinkBusy(true);
    const form = new FormData(e.currentTarget);
    const res = await sendJson(
      "/api/auth/reset-request",
      "POST",
      { email: form.get("email") },
      t.forgot.couldNotSend,
    );
    setLinkBusy(false);
    if (!res.ok) return setLinkError(res.error);
    setLinkSent(true);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    if (form.get("newPassword") !== form.get("confirmPassword")) {
      setError(t.forgot.noMatch);
      return;
    }
    setBusy(true);
    const res = await sendJson<{ twoFactorOff?: boolean }>(
      "/api/auth/recover",
      "POST",
      {
        email: form.get("email"),
        code: form.get("code"),
        newPassword: form.get("newPassword"),
      },
      t.forgot.couldNotReset,
    );
    if (!res.ok) {
      setError(res.error);
      setBusy(false);
      return;
    }
    router.push(res.data.twoFactorOff ? "/settings?recovered=2fa" : "/settings?recovered=1");
    router.refresh();
  }

  return (
    <AccountFrame>
      <h1 className="font-serif text-h1 text-ink md:text-h1-lg">{t.forgot.title}</h1>
      {emailLinks ? (
        <>
          <p className="mt-2 text-base text-sage">{t.forgot.linkIntro}</p>
          {linkSent ? (
            <DoneNote className="mt-6">{t.forgot.linkSent}</DoneNote>
          ) : (
            <form onSubmit={requestLink} className="mt-6 space-y-5">
              <div>
                <label className="label mb-1.5" htmlFor="link-email">
                  {t.forgot.email}
                </label>
                <input
                  id="link-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  required
                  className="field"
                />
              </div>
              {linkError && (
                <p className="text-base text-danger" role="alert">
                  {linkError}
                </p>
              )}
              <button type="submit" disabled={linkBusy} className="btn-primary w-full">
                {linkBusy ? t.forgot.sending : t.forgot.emailMe}
              </button>
            </form>
          )}
          <h2 className="mt-12 border-t border-mist pt-8 font-serif text-h2 text-ink">{t.forgot.orCode}</h2>
          <p className="mt-2 text-base text-sage">{t.forgot.codeIntro}</p>
        </>
      ) : (
        <p className="mt-2 text-base text-sage">{t.forgot.codeOnly}</p>
      )}

      <form onSubmit={onSubmit} className="mt-6 space-y-5">
        <div>
          <label className="label mb-1.5" htmlFor="email">
            {t.forgot.email}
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
          <label className="label mb-1.5" htmlFor="code">
            {t.forgot.code}
          </label>
          <input
            id="code"
            name="code"
            autoComplete="one-time-code"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="XXXXX-XXXXX-XXXXX-XXXXX"
            required
            dir="ltr"
            className="field font-mono text-start"
          />
        </div>
        <div>
          <label className="label mb-1.5" htmlFor="newPassword">
            {t.forgot.newPassword}
          </label>
          <input
            id="newPassword"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={72}
            required
            className="field"
          />
        </div>
        <div>
          <label className="label mb-1.5" htmlFor="confirmPassword">
            {t.forgot.confirm}
          </label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={72}
            required
            className="field"
          />
        </div>

        {error && (
          <p className="text-base text-danger" role="alert">
            {error}
          </p>
        )}

        {/* With a link to ask for, that is the page's one big button; the code is the other way. */}
        <button type="submit" disabled={busy} className={(emailLinks ? "btn-ghost" : "btn-primary") + " w-full"}>
          {busy ? t.forgot.resetting : t.forgot.reset}
        </button>
      </form>

      <p className="mt-10 text-sm text-sage">
        {emailLinks ? t.forgot.noCodeNoEmail : t.forgot.noCode} {t.forgot.selfHosted}
      </p>
      <Link href="/login" className={"mt-2 text-label " + QUIET_LINK}>
        {t.forgot.backToSignIn}
      </Link>
    </AccountFrame>
  );
}
