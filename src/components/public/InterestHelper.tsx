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
    <section className="card space-y-5 px-gutter py-5 sm:p-7" aria-labelledby="interest-title">
      <h2 id="interest-title" className="font-serif text-h2 text-ink">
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
      <p className="text-sm text-sage">{w.statement}</p>

      {paid > 0 ? (
        <div className="space-y-5 border-t border-mist pt-5" aria-live="polite">
          {total > 0 ? (
            // The account as one line: what is yours in pine, the interest in red.
            <div>
              <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full" aria-hidden>
                <div className="h-full bg-pine" style={{ width: `${(1 - share) * 100}%` }} />
                <div className="h-full bg-danger" style={{ width: `${Math.max(share * 100, 2)}%` }} />
              </div>
              <div className="mt-2.5 flex justify-between gap-3">
                <span>
                  <span className="block text-sm text-sage">{w.yours}</span>
                  <span className="font-serif text-xl text-ink nums">{money(yours)}</span>
                </span>
                <span className="text-end">
                  <span className="block text-sm text-sage">{w.interest}</span>
                  <span className="font-serif text-xl text-danger nums">{money(paid)}</span>
                </span>
              </div>
            </div>
          ) : null}
          <ol className="divide-y divide-mist border-y border-mist">
            {[
              fmt(w.giveAway, { amount: money(paid) }),
              w.notZakat,
              ...(total > 0 ? [fmt(w.count, { yours: money(yours), total: money(total) })] : []),
            ].map((text, i) => (
              <li key={i} className="flex gap-4 py-3.5">
                <span className="w-4 shrink-0 font-serif text-xl leading-snug text-brassDeep nums" aria-hidden>
                  {i + 1}
                </span>
                <p className="text-base text-ink">
                  <Bold text={text} className="font-semibold nums" />
                </p>
              </li>
            ))}
          </ol>
          <label
            className={
              "flex min-h-[56px] cursor-pointer items-center gap-3 rounded-tile border px-4 py-3 transition-colors " +
              (given ? "border-pine bg-pine/[0.06] shadow-[inset_0_0_0_1px_rgb(var(--c-pine))]" : "border-mist bg-surface hover:border-edge")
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
            <Link href={localePath(locale, "/my")} className="font-semibold text-pine underline decoration-pine/40 underline-offset-4 hover:decoration-pine">
              {w.my}
            </Link>
            {after}
          </p>
        </div>
      ) : null}
    </section>
  );
}
