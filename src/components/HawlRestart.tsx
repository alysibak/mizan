"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-fetch";
import type { Madhhab } from "@/lib/madhhab";
import { addDays, readableDay } from "@/lib/dates";
import { fmt } from "@/i18n/config";
import { useAppText } from "@/components/AppText";

/**
 * Wealth dipped below nisab during the year. Whether that restarts the hawl
 * is a known school difference, so the choice is the user's to make.
 */
export default function HawlRestart({
  madhhab,
  hawlStart,
  today,
}: {
  madhhab: Madhhab;
  hawlStart: string;
  /** The user's own calendar day, YYYY-MM-DD. */
  today: string;
}) {
  const router = useRouter();
  const { t, dates } = useAppText();
  const r = t.year.restart;
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!window.confirm(fmt(r.confirm, { date: readableDay(date, dates) }))) {
      return;
    }
    setBusy(true);
    setError(null);
    const res = await sendJson("/api/settings/hawl-restart", "POST", { date }, r.couldNot);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setOpen(false);
    router.refresh();
  }

  return (
    <div className="mt-5 border-t border-mist pt-4">
      <button
        type="button"
        className="inline-flex min-h-[44px] items-center text-sm text-pine hover:underline"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {r.question}
      </button>
      {open && (
        <div className="mt-3 space-y-3 text-sm text-sage">
          <p>
            {r.body}
            {madhhab === "hanafi" ? ` ${r.hanafi}` : ""} {r.ask}
          </p>
          <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
            <div>
              <label className="label mb-1.5" htmlFor="hawl-restart">
                {r.day}
              </label>
              <input
                id="hawl-restart"
                type="date"
                className="field"
                // The day it began is no restart; the server refuses it.
                min={addDays(hawlStart, 1)}
                max={today}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn-ghost" disabled={busy || !date}>
              {busy ? t.common.saving : r.button}
            </button>
          </form>
          {error && (
            <p className="text-danger" role="alert">
              {error}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
