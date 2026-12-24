"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-fetch";
import { setStoredValue } from "@/lib/client-store";
import { readableDay } from "@/lib/dates";
import { fmt } from "@/i18n/config";
import { useAppText } from "@/components/AppText";

/**
 * Keep a copy of the year. Once the zakat day has come, the same tap also
 * starts counting the next year, so closing a year is one thing to do.
 */
export default function FreezeYearButton({
  defaultLabel,
  emphasize = false,
  nextStart = null,
}: {
  defaultLabel: string;
  emphasize?: boolean;
  /** The day the next zakat year starts, when this one can be closed now. */
  nextStart?: string | null;
}) {
  const router = useRouter();
  const { t, dates } = useAppText();
  const y = t.year;
  const [open, setOpen] = useState(emphasize);
  const [label, setLabel] = useState(defaultLabel);
  const [letter, setLetter] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function freeze(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await sendJson<{ id: string }>(
      "/api/snapshots",
      "POST",
      {
        label: label.trim() || defaultLabel,
        letterToNextYear: letter.trim() || null,
      },
      y.couldNotKeep,
    );
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    const data = res.data;
    // A new year starts the forgotten-wealth checklist fresh.
    setStoredValue("mizan-forgotten-checked", null);
    if (nextStart) {
      const rolled = await fetch("/api/settings/roll-hawl", { method: "POST" }).catch(() => null);
      if (rolled?.ok) {
        router.push(`/year?rolled=${encodeURIComponent(nextStart)}`);
        router.refresh();
        return;
      }
    }
    router.push(`/year/snapshots/${data.id}`);
    router.refresh();
  }

  if (!open) {
    return (
      <div>
        <button
          type="button"
          className={(emphasize ? "btn-primary" : "btn-ghost") + " w-full sm:w-auto"}
          onClick={() => setOpen(true)}
        >
          {nextStart ? t.cycle.close : y.keepCopy}
        </button>
        <p className="mt-2 max-w-prose text-sm text-sage">
          {nextStart ? fmt(y.closeHelp, { date: readableDay(nextStart, dates) }) : y.keepHelp}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={freeze} className="max-w-xl space-y-5">
      <div>
        <label className="label mb-1.5" htmlFor="copy-name">
          {y.nameCopy}
        </label>
        <input
          id="copy-name"
          className="field"
          dir="auto"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          maxLength={80}
        />
      </div>
      <div>
        <label className="label mb-1.5" htmlFor="letter">
          {y.noteLabel}
        </label>
        <textarea
          id="letter"
          className="field min-h-[6rem] resize-y"
          dir="auto"
          maxLength={2000}
          value={letter}
          onChange={(e) => setLetter(e.target.value)}
          placeholder={y.notePlaceholder}
        />
        <p className="mt-1.5 text-sm text-sage">{y.noteHelp}</p>
      </div>
      {nextStart ? <p className="max-w-prose text-sm text-sage">{fmt(y.closeHelp, { date: readableDay(nextStart, dates) })}</p> : null}
      {error ? (
        <p className="text-base text-danger" role="alert">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn-primary w-full sm:w-auto" disabled={busy}>
          {busy ? t.common.saving : nextStart ? y.closeButton : y.keepTheCopy}
        </button>
        {!emphasize && (
          <button type="button" className="btn-ghost w-full sm:w-auto" onClick={() => setOpen(false)} disabled={busy}>
            {t.common.cancel}
          </button>
        )}
      </div>
    </form>
  );
}
