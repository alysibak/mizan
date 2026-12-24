"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-fetch";
import { plural, useAppText } from "@/components/AppText";
import { fmt } from "@/i18n/config";
import DoneNote from "@/components/DoneNote";

type RestoreCounts = {
  assets: number;
  liabilities: number;
  giving: number;
  snapshots?: number;
};

export default function DataBackup() {
  const router = useRouter();
  const { t, intl } = useAppText();
  const b = t.settings.backup;
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function restore(file: File) {
    setError(null);
    setMessage(null);
    // A file that is not a backup at all is turned away before asking to
    // replace anything.
    let payload: unknown;
    try {
      payload = JSON.parse(await file.text());
    } catch {
      setError(fmt(b.unchanged, { error: t.errors["This file is not a Mizan backup."] }));
      return;
    }
    if (!window.confirm(b.confirm)) return;
    setBusy(true);
    const res = await sendJson<RestoreCounts>(
      "/api/import",
      "POST",
      payload,
      b.couldNotRestore,
    );
    setBusy(false);
    if (!res.ok) {
      setError(fmt(b.unchanged, { error: res.error }));
      return;
    }
    const d = res.data;
    const counts = {
      assets: plural(b.counts.assets, d.assets, intl),
      debts: plural(b.counts.debts, d.liabilities, intl),
      gifts: plural(b.counts.gifts, d.giving, intl),
    };
    setMessage(
      d.snapshots != null
        ? fmt(b.restoredYears, { ...counts, years: plural(b.counts.years, d.snapshots, intl) })
        : fmt(b.restored, counts),
    );
    router.refresh();
  }

  return (
    <section className="space-y-3 border-t border-mist pt-6">
      <h2 className="text-base font-semibold text-ink">{b.title}</h2>
      <p className="text-base text-sage">{b.body}</p>
      <div className="flex flex-wrap gap-3">
        <a href="/api/export" className="btn-ghost" download>
          {b.download}
        </a>
        <label className="btn-ghost cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-pine">
          {b.restore}
          <input
            type="file"
            accept="application/json,.json"
            className="sr-only"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void restore(file);
            }}
          />
        </label>
      </div>
      {message && <DoneNote>{message}</DoneNote>}
      {error && (
        <p className="text-base text-danger" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
