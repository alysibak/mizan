"use client";

import Link from "next/link";
import {
  IconBalance,
  IconBank,
  IconBox,
  IconCar,
  IconCash,
  IconFridge,
  IconOwed,
  IconReceipt,
  IconShelf,
  IconShop,
} from "@/components/icons";
import { CurrencySelect, useVisitorCurrency } from "@/components/public/VisitorCurrency";
import { useMetalPrices } from "@/components/public/useMetalPrices";
import { BalanceScale } from "@/components/public/BalanceScale";
import { useMyDraft } from "@/components/public/useMyDraft";
import { MoneyInput } from "@/components/ZakatCalculator";
import { LOCALE_INFO, fmt, localePath, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages/en";
import { inCurrency, type CalcLine } from "@/lib/calculator";
import { formatMoney } from "@/lib/money";
import { TOLA_NISAB_TOLAS, gramsText, nisabGrams, usesTolaNisab } from "@/lib/nisab";

/** The planner's words in one language, with the calculator's names for what else was counted. */
export type ShopWords = Messages["shopPage"]["planner"] & {
  /** The calculator's name for each kind of wealth, by its key. */
  calcFields: Record<string, string>;
  /** "Money in {currency}". */
  inCurrency: string;
  /** Said when money in another currency has no rate. */
  rateMissing: string;
};

type Item = keyof ShopWords["items"];
const COUNTED: { key: Item; Icon: typeof IconBox }[] = [
  { key: "goods", Icon: IconBox },
  { key: "till", Icon: IconCash },
  { key: "owed", Icon: IconOwed },
];
const NOT_COUNTED: { key: Item; Icon: typeof IconBox }[] = [
  { key: "building", Icon: IconShop },
  { key: "shelves", Icon: IconShelf },
  { key: "fridges", Icon: IconFridge },
  { key: "scales", Icon: IconBalance },
  { key: "van", Icon: IconCar },
];

/** The shop's figures are the visitor's own figures: the same ones the calculator keeps. */
type ShopField = keyof ShopWords["fields"];

const FIELDS: { key: ShopField; Icon: typeof IconBox; minus?: boolean }[] = [
  { key: "business", Icon: IconBox },
  { key: "cash", Icon: IconCash },
  { key: "bank", Icon: IconBank },
  { key: "receivables", Icon: IconOwed },
  { key: "debts", Icon: IconReceipt, minus: true },
];

function Tile({ label, Icon, counted }: { label: string; Icon: typeof IconBox; counted: boolean }) {
  return (
    <li className="flex flex-col items-center gap-1.5 text-center">
      <span
        className={
          "relative flex h-14 w-14 items-center justify-center rounded-full border " +
          (counted ? "border-pine/40 bg-pine/5 text-pine" : "border-mist bg-paper text-sage")
        }
      >
        <Icon className="h-7 w-7" />
        <span
          className={
            "absolute -bottom-1 -end-1 flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold text-surface " +
            (counted ? "bg-pine" : "bg-danger")
          }
        >
          {counted ? "✓" : "✕"}
        </span>
      </span>
      <span className="text-xs leading-snug text-ink">{label}</span>
    </li>
  );
}

/**
 * Zakat for a small shop, in pictures: what counts and what does not, then
 * the figures. They are the visitor's own figures, shared with the
 * calculator and My zakat, so the answer is their whole zakat, shop
 * included, and nothing is counted twice.
 */
export default function ShopPlanner({ locale, words: w }: { locale: Locale; words: ShopWords }) {
  const intl = LOCALE_INFO[locale].intl;
  const [visitorCurrency, setVisitorCurrency] = useVisitorCurrency();
  const { draft, outcome, started, ratesMissing, update } = useMyDraft(visitorCurrency, intl);
  const currency = draft.currency;
  const prices = useMetalPrices(currency);
  const money = (n: number) => formatMoney(n, currency, intl);
  // The calculator's names for what else was counted; English keeps each line's own.
  const lineLabel = (l: CalcLine) =>
    locale === "en" || l.account
      ? l.label
      : l.key === "foreign" && l.currency
        ? fmt(w.inCurrency, { currency: l.currency })
        : (w.calcFields[l.key] ?? l.label);
  // Nisab's weight: in grams, or in tola too where it is reckoned by the tola.
  const weight = (metal: "silver" | "gold") => {
    const grams = gramsText(nisabGrams(currency)[metal], intl);
    return usesTolaNisab(currency)
      ? fmt(w.tola, { tola: gramsText(TOLA_NISAB_TOLAS[metal], intl), grams })
      : fmt(w.grams, { grams });
  };
  const [dueBefore, dueAfter = ""] = w.due.split("{amount}");
  const { result, needsPrices } = outcome;
  const nisab = result.nisab;
  const value = (key: ShopField) => (key === "debts" ? draft.debts : (draft.amounts[key] ?? ""));
  const set = (key: ShopField, v: string) =>
    update(key === "debts" ? { debts: v } : { amounts: { ...draft.amounts, [key]: v } });
  // Other things already entered elsewhere (gold, shares, money abroad…), counted in the same answer.
  const others = outcome.lines.filter((l) => !FIELDS.some((f) => f.key === l.key));

  return (
    <div className="space-y-6">
      <section className="card p-5 sm:p-6" aria-labelledby="shop-what">
        <h2 id="shop-what" className="font-serif text-2xl text-ink">
          {w.whatTitle}
        </h2>
        <p className="mt-1 text-sm text-sage">{w.whatBody}</p>
        <ul className="mt-5 grid grid-cols-3 gap-3" aria-label={w.counted}>
          {COUNTED.map(({ key, Icon }) => (
            <Tile key={key} label={w.items[key]} Icon={Icon} counted />
          ))}
        </ul>
        <ul className="mt-5 grid grid-cols-3 gap-3 border-t border-mist pt-5 sm:grid-cols-5" aria-label={w.notCounted}>
          {NOT_COUNTED.map(({ key, Icon }) => (
            <Tile key={key} label={w.items[key]} Icon={Icon} counted={false} />
          ))}
        </ul>
      </section>

      <section className="card space-y-5 p-5 sm:p-6" aria-labelledby="shop-figures">
        <h2 id="shop-figures" className="font-serif text-2xl text-ink">
          {w.figuresTitle}
        </h2>
        <div className="sm:max-w-xs">
          <CurrencySelect
            value={currency}
            onChange={(c) => {
              setVisitorCurrency(c);
              update((d) => inCurrency(d, c));
            }}
            label={w.currency}
            locale={locale}
          />
        </div>
        <div className="space-y-4">
          {FIELDS.map(({ key, Icon, minus }) => (
            <div key={key} className="flex items-start gap-3">
              <span
                className={
                  "mt-6 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border " +
                  (minus ? "border-danger/40 text-danger" : "border-pine/30 bg-pine/5 text-pine")
                }
                aria-hidden
              >
                <Icon className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <MoneyInput
                  id={`shop-${key}`}
                  label={w.fields[key].label}
                  currency={currency}
                  value={value(key)}
                  onChange={(v) => set(key, v)}
                  intl={intl}
                  decimal={draft.decimal}
                />
                {w.fields[key].hint ? (
                  <p className="mt-1 text-xs leading-relaxed text-sage">{w.fields[key].hint}</p>
                ) : null}
              </div>
            </div>
          ))}
        </div>
        {others.length || ratesMissing ? (
          <div className="border-s-2 border-brass ps-3 text-sm">
            <p className="font-medium text-ink">{w.others}</p>
            <ul className="mt-1 space-y-0.5 text-sage">
              {others.map((l, i) => (
                <li key={`${l.account ?? l.key}-${i}`} className="flex justify-between gap-3">
                  <span>{lineLabel(l)}</span>
                  <span className="nums">{money(l.amount * l.zakatablePortion)}</span>
                </li>
              ))}
              {ratesMissing ? (
                <li>
                  {w.calcFields.foreign}: <span className="text-warn">{w.rateMissing}</span>
                </li>
              ) : null}
            </ul>
            <Link
              href={localePath(locale, "/calculator")}
              className="mt-1 inline-block font-medium text-pine hover:underline"
            >
              {w.change}
            </Link>
          </div>
        ) : null}
        <fieldset>
          <legend className="label mb-1.5">{w.nisab}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {(["silver", "gold"] as const).map((s) => (
              <label
                key={s}
                className={
                  "flex cursor-pointer gap-3 border px-3 py-2.5 transition " +
                  (draft.standard === s ? "border-pine bg-pine/5" : "border-mist hover:border-sage")
                }
              >
                <input
                  type="radio"
                  name="shop-nisab"
                  checked={draft.standard === s}
                  onChange={() => update({ standard: s })}
                  className="mt-1 accent-[rgb(var(--c-pine))]"
                />
                <span>
                  <span className="block text-sm font-medium text-ink">
                    {fmt(s === "silver" ? w.silver : w.gold, { weight: weight(s) })}
                  </span>
                  <span className="block text-xs text-sage nums">
                    {prices.gold !== null
                      ? money(prices.nisab[s])
                      : prices.failed
                        ? w.priceFailed
                        : w.priceLoading}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      {started && !needsPrices ? (
        <section className="card p-5 sm:p-6" aria-labelledby="shop-result" aria-live="polite">
          <BalanceScale
            net={result.netZakatable}
            nisab={nisab}
            money={money}
            labels={{ you: w.you, nisab: w.nisab }}
          />
          <h2 id="shop-result" className="mt-4 text-center font-serif text-3xl text-ink">
            {result.isDue ? (
              <>
                {dueBefore}
                <span className="text-pine nums">{money(result.zakatDue)}</span>
                {dueAfter}
              </>
            ) : (
              w.none
            )}
          </h2>
          <p className="mt-2 text-center text-sm text-sage">
            {result.isDue ? w.dueBody : w.noneBody}
          </p>
          <p className="mt-4 text-center">
            <Link href={localePath(locale, "/my")} className="font-medium text-pine hover:underline">
              {w.saved} <span aria-hidden className="inline-block rtl:-scale-x-100">→</span>
            </Link>
          </p>
        </section>
      ) : null}
    </div>
  );
}
