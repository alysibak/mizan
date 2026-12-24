"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toCents } from "@/lib/money";
import { plainMoney } from "@/components/plain-money";
import { inAccountLanguage, sendJson } from "@/lib/client-fetch";
import { useAppText } from "@/components/AppText";
import AmountField from "@/components/AmountField";
import { fmt } from "@/i18n/config";
import { IconTick } from "@/components/icons";

type Receivable = { id: string; label: string; amount: number };

/**
 * A line and its sum as the plain words of an <option>, which cannot hold
 * <bdi>: the name isolated, so a Latin name keeps its brackets in place
 * right to left, and the sum's currency kept whole ("CA$ 1,500", not "$CA").
 */
function optionText(label: string, amount: number, currency: string, locale: string): string {
  return `\u2068${label}\u2069 (${plainMoney(amount, currency, locale)})`;
}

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
      <h1 className="mt-1 font-serif text-h1 text-ink md:text-h1-lg">{k.title}</h1>
      <p className="mt-3 max-w-prose text-base text-sage">{k.intro}</p>
    </header>
  );

  if (done) {
    return (
      <div className="max-w-2xl">
        {header}
        <div className="mt-8 border-t border-mist pt-6" role="status">
          <p className="flex items-start gap-2 font-serif text-h2 text-ink">
            <IconTick className="mt-[0.3em] h-6 w-6 shrink-0 text-gain" />
            <span className="min-w-0">{k.done}</span>
          </p>
          <p className="mt-2 text-base text-sage">{k.accept}</p>
          <Link href="/dashboard" className="btn-primary mt-6 w-full px-6 sm:w-auto">
            {k.seeZakat}
          </Link>
        </div>
      </div>
    );
  }

  if (!receivables.length) {
    return (
      <div className="max-w-2xl">
        {header}
        <p className="mt-8 max-w-prose border-t border-mist pt-6 text-base text-ink">{k.nothing}</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl">
      {header}
      <form onSubmit={onSubmit} className="mt-8 space-y-5 sm:max-w-md">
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
                {optionText(r.label, r.amount, currency, intl)}
              </option>
            ))}
          </select>
        </div>
        {/* No more than is owed: checked when it is sent. */}
        <AmountField id="amount" label={fmt(k.howMuch, { currency })} value={amount} onChange={setTyped} />
        {error && (
          <p className="text-base text-danger" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn-primary w-full px-6 sm:w-auto" disabled={busy}>
          {busy ? t.common.saving : k.button}
        </button>
      </form>
    </div>
  );
}
