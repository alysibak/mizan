"use client";

import { useState } from "react";
import { sendJson } from "@/lib/client-fetch";
import { useAppText, withParts } from "@/components/AppText";

export interface EmailState {
  verified: boolean;
  reminders: boolean;
  /** From a confirmation link just followed. */
  status: "confirmed" | "expired" | null;
}

/** Confirm the address, then optionally get hawl reminders by email. */
export default function EmailPanel({ email, state }: { email: string; state: EmailState }) {
  const { t } = useAppText();
  const k = t.security.email;
  const address = <bdi dir="ltr">{email}</bdi>;
  const [sent, setSent] = useState(false);
  const [reminders, setReminders] = useState(state.reminders);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function sendLink() {
    setBusy(true);
    setError(null);
    const res = await sendJson("/api/account/email", "POST", undefined, k.couldNotSend);
    setBusy(false);
    if (!res.ok) return setError(res.error);
    setSent(true);
  }

  async function toggle(next: boolean) {
    // Shown at once; put back if the server refuses.
    setReminders(next);
    setBusy(true);
    setError(null);
    const res = await sendJson(
      "/api/account/email",
      "PUT",
      { reminders: next },
      k.couldNotSave,
    );
    setBusy(false);
    if (!res.ok) {
      setReminders(!next);
      setError(res.error);
    }
  }

  return (
    <div id="email" className="scroll-mt-20 space-y-3">
      <h3 className="font-serif text-base text-ink">{k.title}</h3>
      {state.status === "confirmed" ? (
        <p className="border border-pine/30 bg-pine/5 px-4 py-3 text-sm text-ink" role="status">
          {k.confirmed}
        </p>
      ) : null}
      {state.status === "expired" ? (
        <p className="border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger" role="alert">
          {k.expired}
        </p>
      ) : null}

      {state.verified ? (
        <>
          <p className="text-sm text-sage">{withParts(k.verified, { email: address })}</p>
          <label className="flex items-start gap-3 text-sm text-ink">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 accent-pine"
              checked={reminders}
              disabled={busy}
              onChange={(e) => void toggle(e.target.checked)}
            />
            <span>
              {k.reminders}
              <span className="block text-xs text-sage">{k.remindersNote}</span>
            </span>
          </label>
        </>
      ) : (
        <>
          <p className="text-sm text-sage">{withParts(k.confirm, { email: address })}</p>
          {sent ? (
            <p className="text-sm text-ink" role="status">
              {k.sent}
            </p>
          ) : (
            <button type="button" className="btn-ghost" onClick={sendLink} disabled={busy}>
              {k.send}
            </button>
          )}
        </>
      )}
      {error && (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
