"use client";

import { useState } from "react";
import { sendJson } from "@/lib/client-fetch";

/**
 * For an admin address not confirmed yet: the admin pages open only for a
 * confirmed one. One tap sends the link; signing in with Google confirms it
 * too, where that is on.
 */
export default function AdminConfirmFirst({
  email,
  canEmail,
  canGoogle,
}: {
  email: string;
  canEmail: boolean;
  canGoogle: boolean;
}) {
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    setBusy(true);
    setError(null);
    const res = await sendJson("/api/account/email", "POST", undefined, "Could not send the link");
    setBusy(false);
    if (!res.ok) return setError(res.error);
    setSent(true);
  }

  return (
    <section aria-labelledby="confirm-first" className="card space-y-5 px-gutter py-5 sm:p-6">
      <h1 id="confirm-first" className="nums font-serif text-h1 text-ink md:text-h1-lg">
        Confirm your email first
      </h1>
      <p className="text-base text-ink">
        The admin pages open only for a confirmed address, so no one else can open an account with yours and see
        them.
      </p>
      {canEmail ? (
        sent ? (
          <p role="status" className="text-base font-medium text-pine">
            Sent to {email}. Open the email, tap the link, then tap Confirm my email. Then come back here.
          </p>
        ) : (
          <button type="button" className="btn-primary" onClick={send} disabled={busy}>
            Send me the link
          </button>
        )
      ) : null}
      {canGoogle ? (
        <p className="text-sm text-sage">
          {canEmail ? "Or sign out, then" : "Sign out, then"} sign in with Google as {email}: that confirms it too.
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-base text-danger">
          {error}
        </p>
      ) : null}
    </section>
  );
}
