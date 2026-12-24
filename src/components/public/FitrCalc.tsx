"use client";

import Link from "next/link";
import { BigFigure } from "@/components/home/Money";
import { CurrencySelect, useVisitorCurrency } from "@/components/public/VisitorCurrency";
import { FITR_KEY, MAX_FITR_PEOPLE, parseFitr, zakatAlFitr } from "@/lib/fitr";
import { useStoredState } from "@/lib/client-store";
import { formatMoney } from "@/lib/money";
import { LOCALE_INFO, fmt, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages/en";

/** Zakat al-Fitr for a household, for a visitor without an account, in their language. */
export default function FitrCalc({
  m,
  currencyLabel,
  locale,
}: {
  m: Messages["fitr"];
  currencyLabel: string;
  locale: Locale;
}) {
  const intl = LOCALE_INFO[locale].intl;
  const [currency, setCurrency] = useVisitorCurrency();
  // Kept in this browser, so the household is there next Ramadan and in My zakat.
  const [fitr, saveFitr] = useStoredState(FITR_KEY, parseFitr);
  const { people, perPerson } = fitr;
  const setPeople = (v: string) => saveFitr({ ...fitr, people: v });
  const setPerPerson = (v: string) => saveFitr({ ...fitr, perPerson: v });
  const count = parseInt(people, 10) || 0;
  const amount = parseFloat(perPerson) || 0;
  const result = zakatAlFitr(count, amount);
  const money = (n: number) => formatMoney(n, currency, intl);
  const countOk = Number.isInteger(count) && count >= 1 && count <= MAX_FITR_PEOPLE;

  return (
    <div className="space-y-6">
      <section className="card space-y-5 px-gutter py-5 sm:p-7">
        <div className="sm:max-w-xs">
          <CurrencySelect
            value={currency}
            onChange={setCurrency}
            label={currencyLabel}
            locale={locale}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label mb-1.5" htmlFor="people">
              {m.people}
            </label>
            <input
              id="people"
              type="number"
              inputMode="numeric"
              min="1"
              max={MAX_FITR_PEOPLE}
              step="1"
              className="field text-lg nums"
              value={people}
              onChange={(e) => setPeople(e.target.value)}
            />
            <p className="mt-1.5 text-sm text-sage">{m.peopleHint}</p>
          </div>
          <div>
            <label className="label mb-1.5" htmlFor="perPerson">
              {fmt(m.perPerson, { currency })}
            </label>
            <input
              id="perPerson"
              type="number"
              inputMode="decimal"
              min="0.01"
              step="0.01"
              className="field text-lg nums"
              placeholder="0.00"
              value={perPerson}
              onChange={(e) => setPerPerson(e.target.value)}
            />
            <p className="mt-1.5 text-sm leading-relaxed text-sage">{m.perPersonHint}</p>
          </div>
        </div>
      </section>

      {/* The sum, as every answer is given: in gold on the night panel. Until
          there is one, what is missing for it. */}
      <div aria-live="polite">
        {result.valid ? (
          <div className="hero pb-5 md:pb-6">
            <p className="text-label font-semibold text-nightSage">{m.total}</p>
            <span className="mt-2 block text-gold">
              <BigFigure amount={result.total} currency={currency} locale={intl} />
            </span>
            <p className="mt-3 text-base text-nightSage nums">{fmt(m.line, { people: count, amount: money(amount) })}</p>
          </div>
        ) : (
          <p className="text-base text-sage">{countOk ? m.needAmount : fmt(m.needPeople, { max: MAX_FITR_PEOPLE })}</p>
        )}
      </div>

      {result.valid ? (
        <p className="text-base leading-relaxed text-sage">
          <Link
            href="/register"
            className="font-semibold text-pine underline decoration-pine/40 underline-offset-4 hover:decoration-pine"
          >
            {m.ledgerLink}
          </Link>{" "}
          {m.ledgerRest}
        </p>
      ) : null}
      <p className="text-sm leading-relaxed text-sage">{m.schools}</p>
    </div>
  );
}
