"use client";

import { CurrencySelect } from "@/components/public/VisitorCurrency";
import { fmt, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages/en";
import { MAX_FOREIGN, parseAmount, typedNumber, type DecimalMark, type ForeignHolding } from "@/lib/calculator";
import { formatMoney } from "@/lib/money";

/**
 * Savings kept in another currency (money back home, a second account): a
 * currency, an amount and a rate to the reader's own currency, each row
 * counted like cash. Choosing a currency fills in today's rate where a free
 * source answers; the reader can always type their own.
 */
export default function ForeignHoldings({
  rows,
  onChange,
  currency,
  decimal,
  locale,
  intl,
  m,
}: {
  rows: ForeignHolding[];
  /** Applies a change to the latest rows (a rate can arrive after typing). */
  onChange: (update: (rows: ForeignHolding[]) => ForeignHolding[]) => void;
  currency: string;
  decimal: DecimalMark | null;
  locale: Locale;
  intl: string;
  m: Messages["calc"]["foreign"];
}) {
  function set(i: number, patch: Partial<ForeignHolding>) {
    onChange((all) => all.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  }

  /** Choose row i's currency, then fill in today's rate if a source answers. */
  async function pick(i: number, code: string) {
    set(i, { currency: code, rate: "" });
    const res = await fetch(`/api/fx?from=${encodeURIComponent(code)}&to=${encodeURIComponent(currency)}`).catch(() => null);
    const data = (await res?.json().catch(() => null)) as { rate?: number } | null;
    const rate = res?.ok && data?.rate && data.rate > 0 ? typedNumber(Number(data.rate.toPrecision(6)), decimal) : "";
    // Only if the row still has that currency and nobody typed a rate meanwhile.
    if (rate) onChange((all) => all.map((r, j) => (j === i && r.currency === code && !r.rate ? { ...r, rate } : r)));
  }

  return (
    <div className="mt-4 border-t border-mist pt-4">
      <h3 className="text-base font-medium text-ink">{m.title}</h3>
      <p className="mt-1 text-sm text-sage">{m.body}</p>
      <ul className="mt-3 space-y-4">
        {rows.map((r, i) => {
          const amount = parseAmount(r.amount, decimal);
          const rate = parseAmount(r.rate, decimal);
          const worth = amount > 0 && rate > 0 ? amount * rate : 0;
          return (
            <li key={i} className="grid gap-3 border border-mist p-3 sm:grid-cols-3">
              <CurrencySelect
                id={`foreign-${i}-currency`}
                label={m.currency}
                value={r.currency}
                locale={locale}
                onChange={(code) => void pick(i, code)}
              />
              <div>
                <label className="label mb-1.5" htmlFor={`foreign-${i}-amount`}>
                  {m.amount} ({r.currency})
                </label>
                <input
                  id={`foreign-${i}-amount`}
                  className="field"
                  inputMode="decimal"
                  value={r.amount}
                  onChange={(e) => set(i, { amount: e.target.value })}
                />
              </div>
              <div>
                <label className="label mb-1.5" htmlFor={`foreign-${i}-rate`}>
                  {fmt(m.rate, { from: r.currency, to: currency })}
                </label>
                <input
                  id={`foreign-${i}-rate`}
                  className="field"
                  inputMode="decimal"
                  value={r.rate}
                  onChange={(e) => set(i, { rate: e.target.value })}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-3">
                <p className="text-sm text-sage nums">
                  {worth > 0 ? `≈ ${formatMoney(worth, currency, intl, { whole: true })}` : r.amount && !r.rate ? m.failed : m.rateHint}
                </p>
                <button
                  type="button"
                  className="inline-flex min-h-[44px] items-center text-sm text-pine hover:underline"
                  onClick={() => onChange((all) => all.filter((_, j) => j !== i))}
                >
                  {m.remove}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      {rows.length < MAX_FOREIGN ? (
        <button
          type="button"
          className="btn-ghost mt-3"
          onClick={() => {
            const code = currency === "USD" ? "PKR" : "USD";
            const at = rows.length;
            onChange((all) => [...all, { currency: code, amount: "", rate: "" }]);
            void pick(at, code);
          }}
        >
          {m.add}
        </button>
      ) : null}
    </div>
  );
}
