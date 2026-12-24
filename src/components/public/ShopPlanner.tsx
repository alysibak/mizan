"use client";

import Link from "next/link";
import {
  IconArrow,
  IconBalance,
  IconBox,
  IconCar,
  IconCash,
  IconClose,
  IconFridge,
  IconOwed,
  IconShelf,
  IconShop,
  IconTick,
} from "@/components/icons";
import { BigFigure } from "@/components/home/Money";
import NisabLine from "@/components/public/NisabLine";
import { CurrencySelect, useVisitorCurrency } from "@/components/public/VisitorCurrency";
import { useMetalPrices } from "@/components/public/useMetalPrices";
import { useMyDraft } from "@/components/public/useMyDraft";
import { Choice, MoneyInput } from "@/components/ZakatCalculator";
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
  /** The calculator's balance line: "Above the nisab", "Nisab (silver)", "Nisab (gold)". */
  above: string;
  nisabSilver: string;
  nisabGold: string;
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

const FIELDS: ShopField[] = ["business", "cash", "bank", "receivables", "debts"];

/**
 * One thing in the shop, as a line of a list: its pictogram and its name,
 * to read, not to tap. What is not counted is set a step quieter.
 */
function Thing({ label, Icon, counted }: { label: string; Icon: typeof IconBox; counted: boolean }) {
  return (
    <li className={"flex items-start gap-3.5 text-base leading-snug " + (counted ? "text-ink" : "text-sage")}>
      <Icon className="mt-px h-6 w-6 shrink-0 text-sage" />
      <span>{label}</span>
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
  // "Your zakat:" names the figure set large under it, so it is shown
  // without its colon; screen readers hear the whole sentence.
  const dueLabel = dueBefore.replace(/\s*:\s*$/, "");
  const { result, needsPrices } = outcome;
  const nisab = result.nisab;
  const value = (key: ShopField) => (key === "debts" ? draft.debts : (draft.amounts[key] ?? ""));
  const set = (key: ShopField, v: string) =>
    update(key === "debts" ? { debts: v } : { amounts: { ...draft.amounts, [key]: v } });
  // Other things already entered elsewhere (gold, shares, money abroad…), counted in the same answer.
  const others = outcome.lines.filter((l) => !(FIELDS as string[]).includes(l.key));

  return (
    <div className="space-y-6">
      {/* What counts and what does not: two short lists to read at a glance,
          like the home page's "Before you start", not tiles to tap. */}
      <section aria-labelledby="shop-what">
        <h2 id="shop-what" className="font-serif text-h2 text-ink">
          {w.whatTitle}
        </h2>
        <div className="mt-4 grid gap-x-10 gap-y-7 sm:grid-cols-2">
          <div>
            <h3 id="shop-counted" className="flex items-center gap-2 text-label font-semibold text-gain">
              <IconTick className="h-5 w-5 shrink-0" />
              {w.counted}
            </h3>
            <ul className="mt-3.5 space-y-3.5" aria-labelledby="shop-counted">
              {COUNTED.map(({ key, Icon }) => (
                <Thing key={key} label={w.items[key]} Icon={Icon} counted />
              ))}
            </ul>
          </div>
          <div>
            <h3 id="shop-not-counted" className="flex items-center gap-2 text-label font-semibold text-sage">
              <IconClose className="h-5 w-5 shrink-0" />
              {w.notCounted}
            </h3>
            <ul className="mt-3.5 space-y-3.5" aria-labelledby="shop-not-counted">
              {NOT_COUNTED.map(({ key, Icon }) => (
                <Thing key={key} label={w.items[key]} Icon={Icon} counted={false} />
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="card space-y-6 px-gutter py-5 sm:p-7" aria-labelledby="shop-figures">
        <h2 id="shop-figures" className="font-serif text-h2 text-ink">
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
        <div className="space-y-5">
          {FIELDS.map((key) => (
            <div key={key}>
              <MoneyInput
                id={`shop-${key}`}
                label={w.fields[key].label}
                currency={currency}
                value={value(key)}
                onChange={(v) => set(key, v)}
                intl={intl}
                decimal={draft.decimal}
              />
              {w.fields[key].hint ? <p className="mt-1.5 text-sm leading-relaxed text-sage">{w.fields[key].hint}</p> : null}
            </div>
          ))}
        </div>
        {others.length || ratesMissing ? (
          <div className="border-s-2 border-brass ps-4">
            <p className="text-base font-semibold text-ink">{w.others}</p>
            <ul className="mt-1.5 space-y-1 text-base text-sage">
              {others.map((l, i) => (
                <li key={`${l.account ?? l.key}-${i}`} className="flex justify-between gap-3">
                  <span>{lineLabel(l)}</span>
                  <span className="nums text-ink">{money(l.amount * l.zakatablePortion)}</span>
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
              className="inline-flex min-h-[44px] items-center text-label font-semibold text-pine underline decoration-pine/40 underline-offset-4 hover:decoration-pine"
            >
              {w.change}
            </Link>
          </div>
        ) : null}
        <fieldset>
          <legend className="label mb-2">{w.nisab}</legend>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {(["silver", "gold"] as const).map((s) => (
              <Choice
                key={s}
                name="shop-nisab"
                checked={draft.standard === s}
                onChange={() => update({ standard: s })}
                title={fmt(s === "silver" ? w.silver : w.gold, { weight: weight(s) })}
                detail={prices.gold !== null ? money(prices.nisab[s]) : prices.failed ? w.priceFailed : w.priceLoading}
              />
            ))}
          </div>
        </fieldset>
      </section>

      {started && !needsPrices ? (
        // The answer as the calculator gives it: the zakat in gold on the
        // night panel, then what counts against the nisab.
        <section aria-labelledby="shop-result" aria-live="polite">
          <div className="hero pb-5 md:pb-6">
            <h2 id="shop-result" aria-label={result.isDue ? fmt(w.due, { amount: money(result.zakatDue) }) : undefined}>
              {result.isDue ? (
                <>
                  <span className="block text-label font-semibold text-nightSage">{dueLabel}</span>
                  <span className="mt-2 block text-gold">
                    <BigFigure amount={result.zakatDue} currency={currency} locale={intl} />
                  </span>
                  {dueAfter.trim() ? <span className="mt-2 block text-base text-nightSage">{dueAfter}</span> : null}
                </>
              ) : (
                <span className="block font-serif text-display-sm font-medium leading-tight text-nightInk">{w.none}</span>
              )}
            </h2>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-nightSage">{result.isDue ? w.dueBody : w.noneBody}</p>
          </div>
          <NisabLine
            net={result.netZakatable}
            nisab={nisab}
            currency={currency}
            intl={intl}
            labels={{ above: w.above, below: w.none, counts: w.you, nisab: draft.standard === "gold" ? w.nisabGold : w.nisabSilver }}
            verdict={result.isDue}
            className="mt-6"
          />
          <Link
            href={localePath(locale, "/my")}
            className="group mt-5 flex min-h-[56px] items-center justify-between gap-4 border-y border-mist py-3 text-base font-semibold text-pine"
          >
            {w.saved}
            <IconArrow className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
          </Link>
        </section>
      ) : null}
    </div>
  );
}
