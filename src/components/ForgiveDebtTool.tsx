"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatMoney, toCents } from "@/lib/money";
import { inAccountLanguage, sendJson } from "@/lib/client-fetch";
import { useAppText } from "@/components/AppText";
import NumberBox from "@/components/NumberBox";
import { fmt } from "@/i18n/config";

type Receivable = { id: string; label: string; amount: number };

/**
 * Forgiving a debt someone owed you: it comes off what you are owed, so it is
 * no longer counted in your zakat. Nothing is written down as sadaqah: that
 * is between you and Allah.
 */
export default function ForgiveDebtTool({
  currency,
  receivables,
}: {
  currency: string;
  receivables: Receivable[];
}) {
  const router = useRouter();
  const { t, intl } = useAppText();
  const k = t.closeYear.forgive;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [assetId, setAssetId] = useState(receivables[0]?.id ?? "");
  const selected = receivables.find((r) => r.id === assetId);
  // All of it, until something else is typed.
  const [typed, setTyped] = useState<string | null>(null);
  const amount = typed ?? String(selected?.amount ?? "");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selected) return;
    const left = toCents(selected.amount - Number(amount));
    // More than the whole debt is a slip, not a wish: letting go of all of it
    // would take the line away.
    if (!(Number(amount) > 0) || left < 0) {
      setError(inAccountLanguage(left < 0 ? "That amount is too large" : "Enter an amount greater than zero"));
      return;
    }
    setBusy(true);
    setError(null);
    const res =
      left === 0
        ? await sendJson(`/api/assets/${selected.id}`, "DELETE")
        : await sendJson(`/api/assets/${selected.id}`, "PATCH", { amount: left });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setDone(true);
    router.refresh();
  }

  const header = (
    <header>
      <p className="eyebrow">{k.eyebrow}</p>
      <h1 className="mt-1 font-serif text-3xl text-ink">{k.title}</h1>
      <p className="mt-2 max-w-xl text-sm text-sage">{k.intro}</p>
    </header>
  );

  if (done) {
    return (
      <div className="space-y-8">
        {header}
        <section className="border border-pine/40 bg-pine/5 px-5 py-6" role="status">
          <p className="font-serif text-xl text-ink">{k.done}</p>
          <p className="mt-2 text-sm text-sage">{k.accept}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/dashboard" className="btn-primary">
              {k.seeZakat}
            </Link>
          </div>
        </section>
      </div>
    );
  }

  if (!receivables.length) {
    return (
      <div className="space-y-8">
        {header}
        <p className="card max-w-lg p-5 text-sm text-sage">
          {k.nothing}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {header}
      <form onSubmit={onSubmit} className="card max-w-lg space-y-4 p-5">
        <div>
          <label className="label mb-1.5" htmlFor="asset">
            {k.who}
          </label>
          <select
            id="asset"
            className="field"
            value={assetId}
            onChange={(e) => {
              setAssetId(e.target.value);
              setTyped(null);
            }}
          >
            {receivables.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label} ({formatMoney(r.amount, currency, intl)})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label mb-1.5" htmlFor="amount">
            {fmt(k.howMuch, { currency })}
          </label>
          <NumberBox id="amount" value={amount} onChange={setTyped} required />
        </div>
        {error && (
          <p className="text-sm text-danger" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? t.common.saving : k.button}
        </button>
      </form>
    </div>
  );
}
