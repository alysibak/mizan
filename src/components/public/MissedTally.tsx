"use client";

import { setStoredValue, useStoredValue } from "@/lib/client-store";
import { CurrencySelect, useVisitorCurrency } from "@/components/public/VisitorCurrency";
import { BigFigure } from "@/components/home/Money";
import { Choice, GivenTracker, MoneyInput } from "@/components/ZakatCalculator";
import { decimalMarkFor, readerMark, withDecimalMark } from "@/lib/calculator";
import {
  MAX_MISSED_YEARS,
  MISSED_KEY as KEY,
  PLAN_MONTHS,
  missedZakat,
  parseTally,
  tallyAmounts,
  type Tally,
} from "@/lib/missed";
import { formatMoney } from "@/lib/money";
import { LOCALE_INFO, fmt, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages/en";

/** "Last year", "2 years ago", in the page's language. */
function yearsAgo(n: number, intl: string): string {
  const text = new Intl.RelativeTimeFormat(intl, { numeric: "auto" }).format(-n, "year");
  return text.charAt(0).toLocaleUpperCase(intl) + text.slice(1);
}

/** "6 months", in the page's language and its plural rules. */
function monthsText(n: number, intl: string): string {
  try {
    return new Intl.NumberFormat(intl, { style: "unit", unit: "month", unitDisplay: "long" }).format(n);
  } catch {
    return String(n);
  }
}

/**
 * Zakat missed in past years, from rough amounts: one figure for every year,
 * or one per year, and a monthly plan to pay it off. Kept in this browser only,
 * so someone paying over months can come back and note what they have given.
 */
export default function MissedTally({
  m,
  calc,
  locale,
}: {
  m: Messages["missed"];
  calc: Messages["calc"];
  locale: Locale;
}) {
  const intl = LOCALE_INFO[locale].intl;
  const [currency, setCurrency] = useVisitorCurrency();
  // Shown and typed with this reader's decimal mark, whichever one the
  // amounts were kept with.
  const decimal = readerMark(intl);
  const kept = parseTally(useStoredValue(KEY), decimalMarkFor(intl));
  const again = (s: string) => withDecimalMark(s, kept.decimal, decimal);
  const tally: Tally = {
    ...kept,
    same: again(kept.same),
    each: kept.each.map(again),
    given: again(kept.given),
    decimal,
  };
  const { years, same, different, each, months, given } = tally;
  const update = (patch: Partial<Tally>) => setStoredValue(KEY, JSON.stringify({ ...tally, ...patch }));

  const amounts = tallyAmounts(tally);
  const countOk = amounts.length > 0;
  const result = missedZakat(amounts, months);
  const money = (n: number) => formatMoney(n, currency, intl);

  function showDifferent() {
    update({ different: true, each: Array.from({ length: MAX_MISSED_YEARS }, (_, i) => each[i] || same) });
  }

  return (
    <div className="space-y-6">
    <section className="card space-y-6 px-gutter py-5 sm:p-7" aria-labelledby="tally">
      <h2 id="tally" className="font-serif text-h2 text-ink">
        {m.tallyTitle}
      </h2>
      <div className="sm:max-w-xs">
        <CurrencySelect value={currency} onChange={setCurrency} label={calc.currency} locale={locale} />
      </div>

      <div className="sm:max-w-xs">
        <label className="label mb-1.5" htmlFor="missed-years">
          {m.yearsLabel}
        </label>
        <input
          id="missed-years"
          type="number"
          inputMode="numeric"
          min="1"
          max={MAX_MISSED_YEARS}
          step="1"
          className="field text-lg nums"
          value={years}
          onChange={(e) => update({ years: e.target.value })}
        />
        <p className="mt-1.5 text-sm leading-relaxed text-sage">{m.yearsHint}</p>
      </div>

      {different ? (
        <div className="space-y-3">
          <p className="text-sm leading-relaxed text-sage">{m.eachHint}</p>
          {countOk ? (
            <ul className="grid gap-3 sm:grid-cols-2">
              {amounts.map((_, i) => (
                <li key={i} className="flex items-end gap-3">
                  <div className="min-w-0 flex-1">
                    <MoneyInput
                      id={`missed-year-${i + 1}`}
                      label={yearsAgo(i + 1, intl)}
                      currency={currency}
                      value={each[i] ?? ""}
                      decimal={decimal}
                      onChange={(v) =>
                        update({
                          each: Array.from({ length: MAX_MISSED_YEARS }, (_, j) => (j === i ? v : (each[j] ?? ""))),
                        })
                      }
                    />
                  </div>
                  <span className="pb-2.5 text-sm text-sage nums" aria-hidden>
                    {result.valid ? money(result.perYear[i]) : ""}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
          <button
            type="button"
            className="inline-flex min-h-[44px] items-center text-label font-semibold text-pine underline decoration-pine/40 underline-offset-4 hover:decoration-pine"
            onClick={() => update({ different: false })}
          >
            {m.sameButton}
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="sm:max-w-xs">
            <MoneyInput
              id="missed-same"
              label={fmt(m.sameLabel, { currency })}
              currency={currency}
              intl={intl}
              decimal={decimal}
              value={same}
              onChange={(v) => update({ same: v })}
            />
          </div>
          <p className="text-sm leading-relaxed text-sage">{m.sameHint}</p>
          <button
            type="button"
            className="inline-flex min-h-[44px] items-center text-label font-semibold text-pine underline decoration-pine/40 underline-offset-4 hover:decoration-pine"
            onClick={showDifferent}
          >
            {m.differentButton}
          </button>
        </div>
      )}

      <fieldset>
        <legend className="label mb-2">{m.planLabel}</legend>
        <div className="grid gap-2.5 sm:grid-cols-3">
          {PLAN_MONTHS.map((n) => (
            <Choice
              key={n}
              name="missed-plan"
              checked={months === n}
              onChange={() => update({ months: n })}
              title={n === 1 ? m.planNow : fmt(m.planOver, { months: monthsText(n, intl) })}
            />
          ))}
        </div>
      </fieldset>

    </section>

      {/* What is owed, as every answer is given: in gold on the night panel,
          then the plan to pay it. Until there is a sum, what is missing for it. */}
      <div aria-live="polite">
        {result.valid ? (
          <div className="hero pb-5 md:pb-6">
            <p className="text-label font-semibold text-nightSage">{m.total}</p>
            <span className="mt-2 block text-gold">
              <BigFigure amount={result.total} currency={currency} locale={intl} />
            </span>
            <p className="mt-3 text-base text-nightSage">{m.line}</p>
            {months > 1 ? (
              <p className="mt-4 border-t border-mist pt-4 text-lg font-semibold text-nightInk nums">
                {fmt(m.perMonth, { amount: money(result.perMonth), months: monthsText(months, intl) })}
              </p>
            ) : null}
          </div>
        ) : (
          <p className="text-base text-sage">{countOk ? m.needAmount : fmt(m.needYears, { max: MAX_MISSED_YEARS })}</p>
        )}
      </div>

      {result.valid ? (
        <GivenTracker
          id="missed-given"
          due={result.total}
          value={given}
          decimal={decimal}
          currency={currency}
          money={money}
          onChange={(v) => update({ given: v })}
          m={calc}
          intl={intl}
        />
      ) : null}

      {years || same || given ? (
        <button
          type="button"
          className="inline-flex min-h-[44px] items-center text-label font-medium text-sage underline decoration-sage/40 underline-offset-4 hover:text-ink"
          onClick={() => {
            if (window.confirm(calc.clearConfirm)) setStoredValue(KEY, null);
          }}
        >
          {calc.clear}
        </button>
      ) : null}
    </div>
  );
}
