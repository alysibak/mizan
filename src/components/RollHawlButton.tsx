"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-fetch";
import { readableDay } from "@/lib/dates";
import { fmt } from "@/i18n/config";
import { useAppText } from "@/components/AppText";

/** Advance ledger hawl start to the tabular due day of the closed cycle. */
export default function RollHawlButton({
  nextStart,
}: {
  /** The current hawl's tabular due day, which becomes the next start. */
  nextStart: string;
}) {
  const router = useRouter();
  const { t, dates } = useAppText();
  const k = t.copy;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const day = readableDay(nextStart, dates);

  async function roll() {
    if (!window.confirm(fmt(k.rollConfirm, { date: day }))) {
      return;
    }
    setBusy(true);
    setError(null);
    const res = await sendJson("/api/settings/roll-hawl", "POST", undefined, k.couldNotRoll);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    // This snapshot stops being the current cycle's once rolled, so the
    // confirmation lives on The year rather than in this button's state.
    router.push(`/year?rolled=${encodeURIComponent(nextStart)}`);
    router.refresh();
  }

  return (
    <div>
      <button
        type="button"
        className="btn-primary"
        disabled={busy}
        onClick={roll}
      >
        {busy ? t.common.saving : fmt(k.rollButton, { date: day })}
      </button>
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
      <p className="mt-2 text-xs text-sage">{k.rollHelp}</p>
    </div>
  );
}
