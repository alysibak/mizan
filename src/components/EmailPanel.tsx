"use client";

import { useState } from "react";
import { sendJson } from "@/lib/client-fetch";
import { useAppText, withParts } from "@/components/AppText";
import DoneNote from "@/components/DoneNote";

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
      <h2 className="text-base font-semibold text-ink">{k.title}</h2>
      {state.status === "confirmed" ? <DoneNote>{k.confirmed}</DoneNote> : null}
      {state.status === "expired" ? (
        <p className="text-base text-danger" role="alert">
          {k.expired}
        </p>
      ) : null}

      {state.verified ? (
        <>
          <p className="text-base text-sage">{withParts(k.verified, { email: address })}</p>
          <label className="flex cursor-pointer items-start gap-3 py-1 text-base text-ink">
            <input
              type="checkbox"
              className="mt-0.5 h-5 w-5 shrink-0 accent-pine"
              checked={reminders}
              disabled={busy}
              onChange={(e) => void toggle(e.target.checked)}
            />
            <span>
              {k.reminders}
              <span className="block text-sm text-sage">{k.remindersNote}</span>
            </span>
          </label>
        </>
      ) : (
        <>
          <p className="text-base text-sage">{withParts(k.confirm, { email: address })}</p>
          {sent ? (
            <DoneNote>{k.sent}</DoneNote>
          ) : (
            <button type="button" className="btn-ghost" onClick={sendLink} disabled={busy}>
              {k.send}
            </button>
          )}
        </>
      )}
      {error && (
        <p className="text-base text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
