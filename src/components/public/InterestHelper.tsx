"use client";

import Link from "next/link";
import Bold from "@/components/public/Bold";
import { CurrencySelect, useVisitorCurrency } from "@/components/public/VisitorCurrency";
import { MoneyInput } from "@/components/ZakatCalculator";
import { readerMark, withDecimalMark } from "@/lib/calculator";
import { formatMoney } from "@/lib/money";
import { useStoredState } from "@/lib/client-store";
import { INTEREST_KEY, interestFigures, parseInterest } from "@/lib/interest";
import { LOCALE_INFO, fmt, localePath, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages/en";

/**
 * Interest a bank paid you, separated from your own money: the savings stay
 * yours and count for zakat; the interest is given away, and is neither
 * zakat nor counted in it. Kept in this browser, so My zakat can remind the
 * visitor until it has been given; never sent.
 */
export default function InterestHelper({ locale, words: w }: { locale: Locale; words: Messages["interestPage"]["helper"] }) {
  const intl = LOCALE_INFO[locale].intl;
  const [currency, setCurrency] = useVisitorCurrency();
  const [kept, save] = useStoredState(INTEREST_KEY, parseInterest);
  const { balance, interest, given } = kept;
  // Read with the decimal mark they were typed with; new typing uses this
  // reader's, and the other figure is written again in it.
  const mark = kept.decimal ?? ".";
  const pageMark = readerMark(intl);
  const again = (s: string) => withDecimalMark(s, mark, pageMark);
  const setBalance = (v: string) => save({ ...kept, balance: v, interest: again(interest), decimal: pageMark });
  const setInterest = (v: string) =>
    save({ ...kept, balance: again(balance), interest: v, decimal: pageMark, given: false });
  const money = (n: number) => formatMoney(n, currency, intl);
  const { balance: total, interest: paid } = interestFigures(kept);
  const yours = Math.max(0, total - paid);
  const share = total > 0 ? paid / total : 0;
  // What My zakat does next, around a link to it.
  const [before, after = ""] = (given ? w.done : w.remind).split("{link}");

  return (
    <section className="card space-y-5 p-5 sm:p-6" aria-labelledby="interest-title">
      <h2 id="interest-title" className="font-serif text-2xl text-ink">
        {w.title}
      </h2>
      <div className="grid gap-4 sm:grid-cols-3">
        <CurrencySelect value={currency} onChange={setCurrency} label={w.currency} locale={locale} />
        <MoneyInput
          id="interest-balance"
          label={w.balance}
          currency={currency}
          value={balance}
          onChange={setBalance}
          intl={intl}
          decimal={mark}
        />
        <MoneyInput
          id="interest-paid"
          label={w.paid}
          currency={currency}
          value={interest}
          onChange={setInterest}
          intl={intl}
          decimal={mark}
        />
      </div>
      <p className="text-xs text-sage">{w.statement}</p>

      {paid > 0 ? (
        <div className="space-y-4 border-t border-mist pt-4" aria-live="polite">
          {total > 0 ? (
            <div>
              <div className="flex h-8 overflow-hidden border border-mist" aria-hidden>
                <div className="h-full bg-pine" style={{ width: `${(1 - share) * 100}%` }} />
                <div
                  className="h-full bg-danger/80"
                  style={{ width: `${Math.max(share * 100, 2)}%` }}
                />
              </div>
              <div className="mt-2 flex justify-between gap-3 text-sm">
                <span>
                  <span className="block text-sage">{w.yours}</span>
                  <span className="font-medium text-pine nums">{money(yours)}</span>
                </span>
                <span className="text-end">
                  <span className="block text-sage">{w.interest}</span>
                  <span className="font-medium text-danger nums">{money(paid)}</span>
                </span>
              </div>
            </div>
          ) : null}
          <ol className="space-y-3">
            <li className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-danger/90 text-sm font-medium text-surface" aria-hidden>
                1
              </span>
              <p className="text-base text-ink">
                <Bold text={fmt(w.giveAway, { amount: money(paid) })} className="font-medium nums" />
              </p>
            </li>
            <li className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-pine text-sm font-medium text-surface" aria-hidden>
                2
              </span>
              <p className="text-base text-ink">
                <Bold text={w.notZakat} className="font-medium" />
              </p>
            </li>
            {total > 0 ? (
              <li className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-pine text-sm font-medium text-surface" aria-hidden>
                  3
                </span>
                <p className="text-base text-ink">
                  <Bold text={fmt(w.count, { yours: money(yours), total: money(total) })} className="font-medium nums" />
                </p>
              </li>
            ) : null}
          </ol>
          <label
            className={
              "flex min-h-[52px] cursor-pointer items-center gap-3 border-2 px-3 py-2 transition " +
              (given ? "border-pine bg-pine/5" : "border-mist hover:border-sage")
            }
          >
            <input
              type="checkbox"
              className="h-5 w-5 shrink-0 accent-[rgb(var(--c-pine))]"
              checked={given}
              onChange={(e) => save({ ...kept, given: e.target.checked })}
            />
            <span className="text-base font-medium text-ink nums">{fmt(w.given, { amount: money(paid) })}</span>
          </label>
          <p className="text-sm text-sage">
            {before}
            <Link href={localePath(locale, "/my")} className="font-medium text-pine hover:underline">
              {w.my}
            </Link>
            {after}
          </p>
        </div>
      ) : null}
    </section>
  );
}
