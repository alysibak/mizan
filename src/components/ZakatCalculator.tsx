"use client";

import {
  Suspense,
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { IconArrow, IconChevron } from "@/components/icons";
import { BigFigure, Money } from "@/components/home/Money";
import NisabLine from "@/components/public/NisabLine";
import { useSearchParams } from "next/navigation";
import {
  CALC_FIELDS,
  CALC_STORAGE_KEY,
  DEFAULT_PORTION_PERCENT,
  VISITOR_CURRENCY_KEY,
  computeDraft,
  currencyForLocale,
  decimalMarkFor,
  draftInMark,
  emptyDraft,
  inCurrency,
  parseAmount,
  parseDraft,
  readerMark,
  type CalcDraft,
  type CalcField,
  type CalcFieldKey,
  type WeighableKey,
  type WeightUnit,
  weightUnitOf,
  withPrices,
  withRates,
} from "@/lib/calculator";
import { gramsText, nisabGrams, usesTolaNisab } from "@/lib/nisab";
import type { AccountDraft, AccountKey } from "@/lib/accounts";
import AccountLines from "@/components/AccountLines";
import ForeignHoldings from "@/components/ForeignHoldings";
import { useTodaysRates } from "@/components/public/useTodaysRates";
import { KARAT_PURITY, TOLA_GRAMS, usesTola } from "@/lib/metals";
import { formatMoney, formatPercent } from "@/lib/money";
import { amountInWords } from "@/lib/number-words";
import { readStoredValue, setStoredValue, useHydrated, useStoredState } from "@/lib/client-store";
import { GUIDE_KEY } from "@/lib/guide-state";
import { MY_KEY, parseMy } from "@/lib/my-zakat";
import { typeTotal, yearNow, type Giving } from "@/lib/zakat-year";
import { track } from "@/lib/analytics";
import { CurrencyOptions } from "@/components/public/VisitorCurrency";
import { LOCALE_INFO, fmt, localePath, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages/en";
import { useSignedIn } from "@/components/useSignedIn";
import { AmountWords, MoneyInput } from "@/components/MoneyInput";

export type CalcMessages = Messages["calc"];
type Explanations = Messages["guide"]["steps"];

/** The guide's plain-words explanations, shown here under "What's the difference?". */
const ExplainContext = createContext<Explanations | null>(null);

/** A choice explained in a sentence or two, closed until asked for. */
export function Difference({ label, text }: { label: string; text?: string | null }) {
  if (!text) return null;
  return (
    <details className="group mt-1 border-s-2 border-brass/60 ps-3">
      <summary className="inline-flex min-h-[40px] max-w-full cursor-pointer list-none items-center gap-1.5 text-sm font-semibold text-pine [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">{label}</span>
        <IconChevron className="h-4 w-4 shrink-0 transition-transform duration-200 group-open:rotate-180" />
      </summary>
      <p className="pb-1 text-sm leading-relaxed text-sage">{text}</p>
    </details>
  );
}

/** Words that act quietly beside the form: underlined, at the label's size. */
const QUIET =
  "inline-flex min-h-[44px] items-center text-start text-label font-semibold text-pine underline decoration-pine/40 decoration-1 underline-offset-[0.25em] hover:decoration-pine";

/** A link on a line of its own, set off by hairlines, with an arrow at the end. */
const LINE = "group flex min-h-[52px] items-center justify-between gap-4 py-2 text-base font-semibold text-pine";
const lineArrow = (
  <IconArrow className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
);

/** A fold's own line: its name, and a chevron that turns as it opens. */
const FOLD = "flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-4 [&::-webkit-details-marker]:hidden";

/** What most people hold; everything else waits behind "More kinds of wealth". */
const COMMON_FIELDS = new Set<CalcFieldKey>(["cash", "bank", "gold", "silver", "jewellery"]);

/**
 * The public calculator. The server renders it empty; once in the browser it
 * remounts with whatever this visitor entered last time, kept only in their
 * own browser storage.
 */
/**
 * The money counted in, said as the guide says it: "Amounts in {currency}",
 * with "Change" beside it.
 */
export interface CurrencyWords {
  amountsIn: string;
  change: string;
}

export default function ZakatCalculator({
  m,
  explain = null,
  locale = "en",
  myLink,
  giveLink,
  currencyWords,
}: {
  m: CalcMessages;
  explain?: Explanations | null;
  locale?: Locale;
  currencyWords: CurrencyWords;
  /** The link to My zakat once zakat is due. */
  myLink?: string;
  /** The link to where to give it, once zakat is due. */
  giveLink?: string;
}) {
  const empty = (
    <Calculator
      key="server"
      initial={emptyDraft()}
      live={false}
      m={m}
      locale={locale}
      myLink={myLink}
      giveLink={giveLink}
      currencyWords={currencyWords}
    />
  );
  // Reading the query string opts out of static rendering below this
  // boundary, so the server still sends the empty calculator.
  return (
    <ExplainContext.Provider value={explain}>
      <Suspense fallback={empty}>
        <LiveCalculator
          m={m}
          locale={locale}
          empty={empty}
          myLink={myLink}
          giveLink={giveLink}
          currencyWords={currencyWords}
        />
      </Suspense>
    </ExplainContext.Provider>
  );
}

function LiveCalculator({
  m,
  locale,
  empty,
  myLink,
  giveLink,
  currencyWords,
}: {
  m: CalcMessages;
  locale: Locale;
  empty: ReactNode;
  currencyWords: CurrencyWords;
  myLink?: string;
  /** The link to where to give it, once zakat is due. */
  giveLink?: string;
}) {
  const hydrated = useHydrated();
  // A link may name the currency (?currency=PKR), as the nisab pages do.
  const asked = useSearchParams().get("currency")?.toUpperCase();
  const wanted = asked && /^[A-Z]{3}$/.test(asked) ? asked : null;
  // The last currency a link asked for. It outlives the query string, which
  // is dropped once applied so a reload keeps whatever the visitor picks next.
  const [applied, setApplied] = useState(wanted);
  if (wanted && wanted !== applied) setApplied(wanted);

  useEffect(() => {
    if (!hydrated || !asked) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("currency");
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }, [hydrated, asked]);

  if (!hydrated) return empty;
  return (
    <Calculator
      key={`client-${applied ?? ""}`}
      initial={storedOrFresh(applied, LOCALE_INFO[locale].intl)}
      live
      m={m}
      locale={locale}
      myLink={myLink}
      giveLink={giveLink}
      currencyWords={currencyWords}
    />
  );
}

/** The figures kept in this browser, written the way this page's reader types, or a fresh draft. */
export function storedOrFresh(wanted: string | null, intl: string): CalcDraft {
  const locale = typeof navigator === "undefined" ? null : navigator.language;
  const stored = parseDraft(readStoredValue(CALC_STORAGE_KEY));
  if (stored) {
    // Early drafts kept no mark: they were typed with the browser's.
    const draft = draftInMark({ ...stored, decimal: stored.decimal ?? decimalMarkFor(locale) }, readerMark(intl));
    return wanted ? inCurrency(draft, wanted) : draft;
  }
  // A currency picked on another page (the beginner's check, a tool) carries over.
  const picked = readStoredValue(VISITOR_CURRENCY_KEY);
  const known = picked && /^[A-Z]{3}$/.test(picked) ? picked : null;
  return emptyDraft(wanted ?? known ?? currencyForLocale(locale), readerMark(intl));
}

type PriceState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ok"; source: string }
  | { status: "error"; message: string };


function Calculator({
  initial,
  live,
  m,
  locale,
  myLink,
  giveLink,
  currencyWords,
}: {
  initial: CalcDraft;
  live: boolean;
  m: CalcMessages;
  locale: Locale;
  currencyWords: CurrencyWords;
  myLink?: string;
  /** The link to where to give it, once zakat is due. */
  giveLink?: string;
}) {
  const intl = LOCALE_INFO[locale].intl;
  const explain = useContext(ExplainContext);
  const signedIn = useSignedIn();
  const [draft, setDraft] = useState<CalcDraft>(initial);
  // Live prices are fetched afresh on every visit, so a draft from last week
  // is weighed against today's nisab. Prices the visitor typed are left alone.
  const typedPrices = Boolean(initial.goldPrice || initial.silverPrice) && !initial.pricesAsOf;
  const autoFetch = live && !typedPrices;
  const [price, setPrice] = useState<PriceState>(
    autoFetch ? { status: "loading" } : { status: "idle" },
  );
  const [ownPricesOpen, setOwnPricesOpen] = useState(live && typedPrices);
  // The currency list, opened by "Change".
  const [pickCurrency, setPickCurrency] = useState(false);
  const [moreOpen, setMoreOpen] = useState(
    () =>
      CALC_FIELDS.some(
        (f) =>
          !COMMON_FIELDS.has(f.key) &&
          (parseAmount(initial.amounts[f.key], initial.decimal) > 0 ||
            Boolean(f.portion && initial.portions[f.portion])),
      ) ||
      Object.values(initial.accounts ?? {}).some((a) => Boolean(a?.balance)) ||
      Boolean(initial.foreign?.length),
  );
  const requested = useRef<string | null>(null);
  const outcome = useMemo(() => computeDraft(draft), [draft]);
  const ratesLooked = useTodaysRates(draft, live, setDraft);
  const { result } = outcome;
  const c = draft.currency;
  const money = (amount: number) => formatMoney(amount, c, intl);

  function update(patch: Partial<CalcDraft>) {
    setDraft((d) => ({ ...d, ...patch }));
  }
  /** Switching to grams starts from the fineness the picker shows first. */
  function setByWeight(key: WeighableKey, on: boolean) {
    setDraft((d) => ({
      ...d,
      byWeight: { ...d.byWeight, [key]: on },
      purity:
        on && !d.purity[key]
          ? { ...d.purity, [key]: String(purityOptionsFor(key)[0].purity) }
          : d.purity,
    }));
  }

  /** One registered account's figures, merged into what is there. */
  function updateAccount(key: AccountKey, patch: AccountDraft) {
    setDraft((d) => ({ ...d, accounts: { ...d.accounts, [key]: { ...d.accounts?.[key], ...patch } } }));
  }

  function updateIn<K extends "amounts" | "byWeight" | "grams" | "purity" | "portions">(
    key: K,
    field: keyof CalcDraft[K],
    value: CalcDraft[K][keyof CalcDraft[K]],
  ) {
    setDraft((d) => ({ ...d, [key]: { ...d[key], [field]: value } }));
  }

  function fetchPrices(currency: string) {
    setPrice({ status: "loading" });
    void loadPrices(currency);
  }

  /** Ask for prices; state changes only once the answer is back. */
  async function loadPrices(currency: string) {
    requested.current = currency;
    const res = await fetch(`/api/metals?currency=${encodeURIComponent(currency)}`).catch(
      () => null,
    );
    const data = (await res?.json().catch(() => null)) as {
      goldPricePerGram?: number;
      silverPricePerGram?: number;
      asOf?: string;
      source?: string;
      error?: string;
    } | null;
    // A newer currency choice has asked again, or the user typed prices.
    if (requested.current !== currency) return;
    const { goldPricePerGram: gold, silverPricePerGram: silver } = data ?? {};
    if (!res?.ok || !data || !gold || !silver) {
      setPrice({
        status: "error",
        // The server's message is English; the page's own words are clearer.
        message: m.pricesUnavailable,
      });
      // Nothing to suggest: show the boxes to type today's prices in.
      setOwnPricesOpen(true);
      return;
    }
    setDraft((d) =>
      d.currency === currency ? withPrices(d, { gold, silver, asOf: data.asOf ?? new Date().toISOString() }) : d,
    );
    setPrice({ status: "ok", source: data.source ?? "a free public source" });
  }

  // First visit in this browser: fetch today's prices for the guessed currency.
  useEffect(() => {
    if (autoFetch) void loadPrices(initial.currency);
    // Only on mount: later fetches follow a currency change or a click.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the draft in this browser so a refresh does not lose it.
  useEffect(() => {
    if (!live) return;
    try {
      localStorage.setItem(CALC_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      /* private mode or storage full: the calculator still works */
    }
  }, [draft, live]);

  /** Typed prices win over a suggestion still on its way. */
  function typePrice(patch: Partial<CalcDraft>) {
    if (requested.current) {
      requested.current = null;
      setPrice({ status: "idle" });
    }
    update({ ...patch, pricesAsOf: null });
  }

  function changeCurrency(currency: string) {
    setDraft((d) => inCurrency(d, currency));
    fetchPrices(currency);
    // The other public pages follow the same choice.
    setStoredValue(VISITOR_CURRENCY_KEY, currency);
  }

  function clearAll() {
    if (!window.confirm(m.clearConfirm)) return;
    // The guide starts again too, not part way through figures that are gone.
    setStoredValue(GUIDE_KEY, null);
    setDraft({
      ...emptyDraft(draft.currency, draft.decimal),
      goldPrice: draft.goldPrice,
      silverPrice: draft.silverPrice,
      pricesAsOf: draft.pricesAsOf,
    });
  }

  // Count a visit that reached an answer, once per page view (no figures sent).
  const counted = useRef(false);
  const empty = outcome.lines.length === 0 && outcome.debts === 0;
  const answered = live && !empty && !outcome.needsPrices;
  useEffect(() => {
    if (!answered || counted.current) return;
    counted.current = true;
    track("Calculated");
  }, [answered]);

  const goldPerGram = parseAmount(draft.goldPrice, draft.decimal);
  const silverPerGram = parseAmount(draft.silverPrice, draft.decimal);
  // Rupees and taka are reckoned by the tola weights (nisabGrams).
  const weights = nisabGrams(c);
  const goldNisab = weights.gold * goldPerGram;
  const silverNisab = weights.silver * silverPerGram;

  const holding = (field: CalcField) => (
    <HoldingField
      key={field.key}
      field={field}
      draft={draft}
      currency={c}
      intl={intl}
      m={m}
      onAmount={(v) => updateIn("amounts", field.key, v)}
      onByWeight={(v) => setByWeight(field.key as WeighableKey, v)}
      onGrams={(v) =>
        setDraft((d) => ({
          ...d,
          grams: { ...d.grams, [field.key]: v },
          weightUnit: d.weightUnit ?? weightUnitOf(d),
        }))
      }
      onUnit={(unit) => update({ weightUnit: unit })}
      onPurity={(v) => updateIn("purity", field.key as WeighableKey, v)}
      onPortion={(v) => field.portion && updateIn("portions", field.portion, v)}
      onJewellery={(v) => update({ jewelleryCounted: v })}
    />
  );

  // One column that never grows past the screen: a wide list (an RRSP's
  // "Count it as") once pushed the whole page sideways on a phone.
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 sm:gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
      <div className="space-y-6 sm:space-y-10 print:hidden">
        {/* The currency is not asked again: it is the one picked on the other
            pages, or guessed from the phone, shown as the guide shows it with
            "Change" beside it. Today's prices for it come under. */}
        <section aria-label={m.yourCurrency} className="space-y-1">
          <p className="text-label text-sage">
            {fmt(currencyWords.amountsIn, { currency: c })} ·{" "}
            <button
              id="calc-change-currency"
              type="button"
              className="inline-flex min-h-[44px] items-center font-semibold text-pine underline decoration-pine/40 decoration-1 underline-offset-[0.25em] hover:decoration-pine"
              aria-expanded={pickCurrency}
              aria-controls="calc-currency-pick"
              onClick={() => setPickCurrency((p) => !p)}
            >
              {currencyWords.change}
            </button>
          </p>
          <div id="calc-currency-pick" className={pickCurrency ? "sm:max-w-sm" : "hidden"}>
            <label className="label mb-1" htmlFor="calc-currency">
              {m.yourCurrency}
            </label>
            <select
              id="calc-currency"
              className="field text-base"
              value={c}
              onChange={(e) => {
                changeCurrency(e.target.value);
                setPickCurrency(false);
              }}
            >
              <CurrencyOptions value={c} locale={locale} />
            </select>
            <p className="mt-1.5 text-sm text-sage">{m.currencyHint}</p>
          </div>

          <div aria-live="polite">
            <p className="text-label text-ink">
              <span className="font-semibold">{m.pricesTitle}</span>{" "}
              {goldPerGram > 0 || silverPerGram > 0 ? (
                <span className="nums">
                  {fmt(m.pricesLine, {
                    gold: goldPerGram > 0 ? money(goldPerGram) : "—",
                    silver: silverPerGram > 0 ? money(silverPerGram) : "—",
                  })}
                </span>
              ) : price.status === "loading" ? null : (
                <span className="text-sage">—</span>
              )}
            </p>
            {usesTola(c) && goldPerGram > 0 && silverPerGram > 0 ? (
              <p className="mt-0.5 text-label text-ink nums">
                {fmt(m.tolaLine, {
                  gold: money(goldPerGram * TOLA_GRAMS),
                  silver: money(silverPerGram * TOLA_GRAMS),
                })}
              </p>
            ) : null}
            <p className="mt-0.5 min-h-[1.25rem] text-sm text-sage">
              {price.status === "loading"
                ? m.fetching
                : price.status === "error"
                  ? price.message
                  : price.status === "ok" && draft.pricesAsOf
                    ? fmt(m.livePricesFrom, {
                        source: price.source,
                        when: priceTime(draft.pricesAsOf, intl),
                      })
                    : draft.pricesAsOf
                      ? fmt(m.pricesFetched, {
                          when: new Date(draft.pricesAsOf).toLocaleDateString(intl),
                        })
                      : draft.goldPrice || draft.silverPrice
                        ? m.usingOwnPrices
                        : null}{" "}
              {price.status !== "loading" ? (
                // A link in the sentence, as links in running text are.
                <button
                  type="button"
                  className="font-semibold text-pine underline decoration-pine/40 decoration-1 underline-offset-[0.25em] hover:decoration-pine"
                  onClick={() => fetchPrices(c)}
                >
                  {draft.pricesAsOf ? m.refreshPrices : m.fetchPrices}
                </button>
              ) : null}
            </p>
          </div>

          <details
            className="group"
            open={ownPricesOpen}
            onToggle={(e) => setOwnPricesOpen(e.currentTarget.open)}
          >
            <summary className="inline-flex min-h-[44px] cursor-pointer list-none items-center gap-1.5 text-label font-semibold text-pine [&::-webkit-details-marker]:hidden">
              {m.enterOwnPrices}
              <IconChevron className="h-4 w-4 shrink-0 transition-transform duration-200 group-open:rotate-180" />
            </summary>
            <p className="mt-1 text-sm leading-relaxed text-sage">{m.pricesLede}</p>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <PriceInput
                id="calc-gold-price"
                label={m.goldPerGram}
                currency={c}
                value={draft.goldPrice}
                onChange={(v) => typePrice({ goldPrice: v })}
              />
              <PriceInput
                id="calc-silver-price"
                label={m.silverPerGram}
                currency={c}
                value={draft.silverPrice}
                onChange={(v) => typePrice({ silverPrice: v })}
              />
            </div>
          </details>
        </section>

        {/* 1. Holdings */}
        <section aria-labelledby="calc-own" className="card px-gutter py-5 sm:p-7">
          <p className="eyebrow">{fmt(m.step, { n: 1 })}</p>
          <h2 id="calc-own" className="mt-1 font-serif text-h2 text-ink">
            {m.ownTitle}
          </h2>
          <p className="mt-1.5 text-base text-sage">{m.ownLede}</p>
          <div className="mt-4 divide-y divide-mist border-t border-mist">
            {CALC_FIELDS.filter((f) => COMMON_FIELDS.has(f.key)).map(holding)}
          </div>
          <details
            className="group border-t border-mist"
            open={moreOpen}
            onToggle={(e) => setMoreOpen(e.currentTarget.open)}
          >
            <summary className={FOLD + " py-3"}>
              <span className="min-w-0">
                <span className="block text-base font-semibold text-pine">{m.moreKinds}</span>
                <span className="mt-0.5 block text-sm text-sage">{m.moreKindsHint}</span>
              </span>
              <IconChevron className="h-5 w-5 shrink-0 text-pine transition-transform duration-200 group-open:rotate-180" />
            </summary>
            <div className="mt-2 divide-y divide-mist">
              {CALC_FIELDS.filter((f) => !COMMON_FIELDS.has(f.key)).map(holding)}
            </div>
            <AccountLines
              draft={draft}
              onChange={updateAccount}
              title={m.accountsTitle}
              note={m.accountsNote}
              words={m.accounts}
              intl={intl}
            />
            <ForeignHoldings
              rows={draft.foreign ?? []}
              onChange={(change) => setDraft((d) => ({ ...d, foreign: change(d.foreign ?? []) }))}
              onRates={(to, rates) => setDraft((d) => withRates(d, to, rates))}
              currency={c}
              decimal={draft.decimal}
              locale={locale}
              intl={intl}
              m={m.foreign}
            />
          </details>
        </section>

        {/* 2. Debts */}
        <section aria-labelledby="calc-owe" className="card px-gutter py-5 sm:p-7">
          <p className="eyebrow">{fmt(m.step, { n: 2 })}</p>
          <h2 id="calc-owe" className="mt-1 font-serif text-h2 text-ink">
            {m.oweTitle}
          </h2>
          <p className="mt-1.5 text-base text-sage">{m.oweLede}</p>
          <Difference label={m.difference} text={explain?.debts.difference} />
          <div className="mt-4 max-w-xs">
            <MoneyInput
              id="calc-debts"
              label={m.debtsDueNow}
              currency={c}
              value={draft.debts}
              onChange={(v) => update({ debts: v })}
              intl={intl}
              decimal={draft.decimal}
            />
          </div>
        </section>

        {/* The choices scholars differ on, already set to the common ones. */}
        <details className="card group px-5 py-2 sm:px-7 sm:py-3">
          <summary className={FOLD + " py-2"}>
            <span className="min-w-0">
              <span className="block font-serif text-xl text-ink">{m.optionsTitle}</span>
              <span className="mt-0.5 block text-sm text-sage">{m.optionsHint}</span>
            </span>
            <IconChevron className="h-5 w-5 shrink-0 text-pine transition-transform duration-200 group-open:rotate-180" />
          </summary>
          <fieldset className="mt-4">
            <legend className="label mb-2">{m.nisabStandard}</legend>
            <div className="mb-2">
              <Difference label={m.difference} text={explain?.nisab.difference} />
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Choice
                name="standard"
                checked={draft.standard === "silver"}
                onChange={() => update({ standard: "silver" })}
                title={fmt(m.silverTitle, { grams: gramsText(weights.silver, intl) })}
                detail={
                  silverNisab > 0
                    ? fmt(m.silverDetailWithValue, { amount: money(silverNisab) })
                    : m.silverDetail
                }
              />
              <Choice
                name="standard"
                checked={draft.standard === "gold"}
                onChange={() => update({ standard: "gold" })}
                title={fmt(m.goldTitle, { grams: gramsText(weights.gold, intl) })}
                detail={goldNisab > 0 ? money(goldNisab) : m.goldDetail}
              />
            </div>
            {usesTolaNisab(c) ? (
              <p className="mt-2 text-sm leading-relaxed text-sage">
                {fmt(m.tolaNisab, {
                  silver: gramsText(weights.silver, intl),
                  gold: gramsText(weights.gold, intl),
                })}
              </p>
            ) : null}
          </fieldset>
          <fieldset className="mb-5 mt-6">
            <legend className="label mb-2">{m.yearBasis}</legend>
            <div className="mb-2">
              <Difference label={m.difference} text={m.basisDifference} />
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Choice
                name="basis"
                checked={draft.basis === "lunar"}
                onChange={() => update({ basis: "lunar" })}
                title={m.lunarTitle}
                detail={m.lunarDetail}
              />
              <Choice
                name="basis"
                checked={draft.basis === "solar"}
                onChange={() => update({ basis: "solar" })}
                title={m.solarTitle}
                detail={m.solarDetail}
              />
            </div>
          </fieldset>
        </details>
      </div>

      {/* The answer, as Home and the guide show it: the zakat in gold on the
          night panel, what counts against the nisab, then the sums. */}
      <aside id="result" aria-labelledby="calc-result" className="scroll-mt-24 lg:sticky lg:top-24">
        <div className="hero pb-5 md:pb-6" aria-live="polite">
          {/* The heading is the answer itself; until there is one, what is
              missing for it is said under the heading, not in it. */}
          <h2 id="calc-result">
            <span className="block text-label font-semibold text-nightSage">{m.resultLabel}</span>{" "}
            {outcome.needsPrices || empty ? null : result.isDue ? (
              <span className="mt-2 block text-gold">
                <BigFigure amount={result.zakatDue} currency={c} locale={intl} />
              </span>
            ) : (
              <span className="mt-2 block py-1 font-serif text-[2.25rem] font-medium leading-tight text-nightInk">{m.noneDue}</span>
            )}
          </h2>
          {outcome.needsPrices || empty ? (
            <p className="mt-2 font-serif text-[1.625rem] leading-snug text-nightInk">
              {outcome.needsPrices ? (draft.standard === "gold" ? m.needsGoldPrice : m.needsSilverPrice) : m.enterHoldings}
            </p>
          ) : null}
          {!outcome.needsPrices && !empty && result.isDue ? (
            <p className="mt-3 text-base text-nightSage nums">
              {fmt(m.rateOf, {
                rate: formatPercent(result.rate, draft.basis === "solar" ? 3 : 1, intl),
                net: money(result.netZakatable),
              })}
            </p>
          ) : null}
        </div>

        {!outcome.needsPrices && !empty ? (
          <NisabLine
            net={result.netZakatable}
            nisab={result.nisab}
            currency={c}
            intl={intl}
            labels={{
              above: m.balanceAbove,
              below: m.balanceBelow,
              counts: m.netWealth,
              nisab: draft.standard === "gold" ? m.nisabGold : m.nisabSilver,
            }}
            className="mt-6"
          />
        ) : null}

        {/* What the balance line adds up, a line each. */}
        {!empty ? (
          <dl className="mt-5 divide-y divide-mist border-y border-mist">
            {outcome.lines.map((line, i) => (
              <div key={`${line.account ?? line.key}-${i}`} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2">
                <dt className="min-w-0 grow basis-[8rem] text-base text-ink">
                  {line.account ? m.accounts.kinds[line.account].label : m.fields[line.key].label}
                  {line.currency ? ` (${line.currency})` : ""}
                  {line.zakatablePortion === 0 && line.key === "jewellery" ? (
                    <span className="block text-sm text-sage">{m.jewelleryNo}</span>
                  ) : line.zakatablePortion < 1 ? (
                    <span className="block text-sm text-sage nums">
                      {fmt(m.shareOf, {
                        share: formatPercent(line.zakatablePortion, 0, intl),
                        amount: money(line.amount),
                      })}
                    </span>
                  ) : null}
                </dt>
                <dd className="ms-auto shrink-0 font-serif text-lg text-ink nums">
                  {line.zakatablePortion === 0 ? "—" : money(line.amount * line.zakatablePortion)}
                </dd>
              </div>
            ))}
            {outcome.needsRates && ratesLooked ? (
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2">
                <dt className="min-w-0 grow basis-[8rem] text-base text-ink">
                  {m.fields.foreign.label}
                  <span className="block text-sm text-warn">{m.foreign.failed}</span>
                </dt>
                <dd className="ms-auto shrink-0 font-serif text-lg text-ink">—</dd>
              </div>
            ) : null}
            {outcome.debts > 0 ? (
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2">
                <dt className="min-w-0 grow basis-[8rem] text-base text-ink">{m.debtsDueNow}</dt>
                <dd className="ms-auto shrink-0 font-serif text-lg text-danger nums">−{money(outcome.debts)}</dd>
              </div>
            ) : null}
            {/* With no nisab yet, the total is said here instead of on the line. */}
            {outcome.needsPrices ? (
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2">
                <dt className="min-w-0 grow basis-[8rem] text-base font-semibold text-ink">{m.netWealth}</dt>
                <dd className="ms-auto shrink-0 font-serif text-lg font-medium text-ink nums">{money(result.netZakatable)}</dd>
              </div>
            ) : null}
          </dl>
        ) : null}

        {outcome.needsWeightPrice ? <p className="mt-4 text-sm text-warn">{m.weightPriceMissing}</p> : null}

        {!empty && !outcome.needsPrices ? (
          result.isDue ? (
            <section className="mt-7" aria-labelledby="calc-next">
              <h3 id="calc-next" className="text-label font-semibold text-ink">
                {m.nextTitle}
              </h3>
              <ol className="mt-3 space-y-2.5">
                {m.nextSteps.map((step, i) => (
                  <li key={step} className="flex items-baseline gap-3 text-base leading-snug text-ink">
                    <span className="w-3 shrink-0 font-serif text-lg leading-none text-brassDeep nums" aria-hidden>
                      {i + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
              {myLink || giveLink ? (
                <ul className="mt-4 divide-y divide-mist border-y border-mist">
                  {myLink ? (
                    <li>
                      <Link href={localePath(locale, "/my")} className={LINE}>
                        <span>{myLink}</span>
                        {lineArrow}
                      </Link>
                    </li>
                  ) : null}
                  {giveLink ? (
                    <li>
                      <Link href={localePath(locale, "/give")} className={LINE}>
                        <span>{giveLink}</span>
                        {lineArrow}
                      </Link>
                    </li>
                  ) : null}
                </ul>
              ) : null}
              <GivenThisYear
                id="calc-given"
                draft={draft}
                due={result.zakatDue}
                money={money}
                onChange={update}
                m={m}
                intl={intl}
                className="mt-2"
              />
            </section>
          ) : (
            <p className="mt-6 text-base leading-relaxed text-ink">{m.belowNext}</p>
          )
        ) : null}

        <p className="mt-5 text-sm leading-relaxed text-sage">{m.hawlNote}</p>

        {/* Printing is for a computer; a phone keeps the figures in this browser. */}
        <div className={"mt-2 flex-wrap gap-x-6 print:hidden " + (empty ? "hidden sm:flex" : "flex")}>
          <button
            type="button"
            className="hidden min-h-[44px] items-center text-label font-semibold text-pine underline decoration-pine/40 decoration-1 underline-offset-[0.25em] hover:decoration-pine sm:inline-flex"
            onClick={() => window.print()}
          >
            {m.print}
          </button>
          {!empty ? (
            <button type="button" className={QUIET} onClick={clearAll}>
              {m.clear}
            </button>
          ) : null}
        </div>

        {/* Signed in already: the figures go into the ledger they have. */}
        {signedIn ? (
          <div className="mt-8 border-t border-mist pt-6 print:hidden">
            <p className="font-serif text-xl text-ink">{m.keepMineTitle}</p>
            <p className="mt-1.5 text-base text-sage">{m.keepMineBody}</p>
            <Link href="/assets#from-phone" className="btn-primary mt-4 w-full">
              {m.keepMineCta}
            </Link>
          </div>
        ) : (
          // On a phone, offered once there is something to keep.
          <div className={"mt-8 border-t border-mist pt-6 print:hidden " + (empty ? "hidden sm:block" : "")}>
            <p className="font-serif text-xl text-ink">{m.keepTitle}</p>
            <p className="mt-1.5 text-base text-sage">{m.keepBody}</p>
            {m.keepNote ? <p className="mt-2 text-sm text-sage">{m.keepNote}</p> : null}
            <Link href="/register?from=calculator" className="btn-primary mt-4 w-full">
              {m.keepCta}
            </Link>
          </div>
        )}
      </aside>

      {/* Phone: the answer stays in view while typing, a tap from the whole of it. */}
      {!empty && !outcome.needsPrices ? (
        <a href="#result" className="bottom-bar fixed inset-x-0 flex flex-wrap items-center justify-between gap-x-4 lg:hidden print:hidden">
          <span className="text-label font-semibold text-ink">{result.isDue ? m.barDue : m.barBelow}</span>
          <span className="ms-auto flex items-center gap-2">
            <Money
              amount={result.isDue ? result.zakatDue : 0}
              currency={c}
              locale={intl}
              className="font-serif text-[min(1.375rem,9vw)] font-medium leading-none text-ink"
            />
            <IconChevron className="h-5 w-5 shrink-0 text-pine" />
          </span>
        </a>
      ) : null}
    </div>
  );
}

/** "7 Oct 2026, 6:43 p.m", without a final dot: the sentence supplies one. */
function priceTime(iso: string, intl: string): string {
  return new Date(iso)
    .toLocaleString(intl, { dateStyle: "medium", timeStyle: "short" })
    .replace(/\.$/, "");
}

export function purityOptionsFor(
  key: WeighableKey | null,
  m?: Pick<CalcMessages, "karat"> & Partial<Pick<CalcMessages, "fineSilver" | "sterling">>,
): { label: string; purity: number }[] {
  if (key === "silver") {
    return [
      { label: m?.fineSilver ?? "Fine (999)", purity: 0.999 },
      { label: m?.sterling ?? "Sterling (925)", purity: 0.925 },
    ];
  }
  return KARAT_PURITY.filter((k) => !k.label.startsWith("Sterling")).map((k) => {
    // "22k (916)" → the template's own word order and karat mark.
    const [, karat, fineness] = /^(\d+)k \((\d+)\)$/.exec(k.label) ?? [];
    return {
      purity: k.purity,
      label: m && karat ? fmt(m.karat, { k: karat, fineness }) : k.label,
    };
  });
}

export function Choice({
  name,
  checked,
  onChange,
  title,
  detail,
}: {
  name: string;
  checked: boolean;
  onChange: () => void;
  title: string;
  detail?: string;
}) {
  return (
    <label
      className={
        "flex min-h-[56px] cursor-pointer items-start gap-3 rounded-tile border px-4 py-3 transition-colors " +
        (checked ? "border-pine bg-pine/[0.06] shadow-[inset_0_0_0_1px_rgb(var(--c-pine))]" : "border-mist bg-surface hover:border-edge")
      }
    >
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onChange}
        className="mt-[0.2rem] h-[1.125rem] w-[1.125rem] shrink-0 accent-[rgb(var(--c-pine))]"
      />
      <span className="min-w-0">
        <span className="block text-base font-medium leading-snug text-ink">{title}</span>
        {detail ? <span className="mt-0.5 block text-sm leading-snug text-sage nums">{detail}</span> : null}
      </span>
    </label>
  );
}

/** Grams or tola, for every weight in the draft. */
export function WeightUnitSwitch({
  unit,
  onUnit,
  m,
  className = "",
}: {
  unit: WeightUnit;
  onUnit: (unit: WeightUnit) => void;
  m: CalcMessages;
  className?: string;
}) {
  return (
    <div className={"flex items-center gap-3 text-sm " + className} role="group" aria-label={m.weighIn}>
      <span className="text-sage">{m.weighIn}</span>
      <span className="segmented">
        {(
          [
            ["g", m.unitGrams],
            ["tola", m.unitTola],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={unit === value}
            onClick={() => onUnit(value)}
            className="segment min-w-[44px] px-3"
          >
            {label}
          </button>
        ))}
      </span>
    </div>
  );
}

/**
 * "Given so far", for anyone who gives their zakat in parts through the year
 * or through Ramadan: what is left, and a word when it is all given.
 */
export function GivenTracker({
  id,
  due,
  value,
  decimal,
  currency,
  money,
  onChange,
  m,
  intl,
  done = false,
  className = "mt-5 border-t border-mist pt-2",
}: {
  id: string;
  due: number;
  value: string;
  decimal: CalcDraft["decimal"];
  currency: string;
  money: (n: number) => string;
  onChange: (v: string) => void;
  m: CalcMessages;
  /** The page's number format, to say a large amount in words. */
  intl?: string;
  /** All of it is given and settled: only that is said. */
  done?: boolean;
  /** Where it sits: by default under a rule, after what comes before it. */
  className?: string;
}) {
  const given = parseAmount(value, decimal);
  const left = Math.max(0, due - given);
  const share = due > 0 ? Math.min(1, given / due) : 0;
  // Folded for the many who give it all at once; open once something is noted.
  const [opened, setOpened] = useState(false);
  // A prayer for acceptance, set as a verse, not boxed.
  const accepted = (
    <figure className="mt-4 border-t border-mist pt-4 text-center">
      <blockquote lang="ar" dir="rtl" className="quran text-2xl text-pine sm:text-3xl">
        رَبَّنَا تَقَبَّلْ مِنَّا ۖ إِنَّكَ أَنتَ السَّمِيعُ الْعَلِيمُ
      </blockquote>
      <figcaption className="mt-2 text-sm text-sage">{m.acceptDua}</figcaption>
    </figure>
  );
  if (done) {
    return (
      <div className={className}>
        <p className="text-base font-semibold text-ink">{m.allGiven}</p>
        {accepted}
      </div>
    );
  }
  return (
    <details
      className={"group " + className}
      open={opened || given > 0}
      onToggle={(e) => setOpened(e.currentTarget.open)}
    >
      <summary className="inline-flex min-h-[44px] cursor-pointer list-none items-center gap-1.5 text-label font-semibold text-pine [&::-webkit-details-marker]:hidden">
        {m.givenFold}
        <IconChevron className="h-4 w-4 transition-transform duration-200 group-open:rotate-180" />
      </summary>
      <div className="mt-2 max-w-[16rem]">
        <MoneyInput
          id={id}
          label={m.givenTitle}
          currency={currency}
          value={value}
          onChange={onChange}
          intl={intl}
          decimal={decimal}
        />
      </div>
      <p className="mt-1.5 text-sm text-sage">{m.givenHint}</p>
      {given > 0 ? (
        <>
          <div className="bar mt-4" aria-hidden>
            <span className="bar-fill transition-[width] duration-300" style={{ width: `${Math.max(share * 100, 1.5)}%` }} />
          </div>
          <p className="mt-2 text-label font-semibold text-ink nums" aria-live="polite">
            {left > 0 ? fmt(m.stillToGive, { amount: money(left) }) : m.allGiven}
          </p>
          {left === 0 ? accepted : null}
        </>
      ) : null}
    </details>
  );
}

/**
 * The tracker for this zakat year, in the guide and the calculator. It is
 * read with My zakat, so what was given for a year that has passed is not
 * taken for this one's, and a year closed there asks for nothing here.
 */
export function GivenThisYear({
  draft,
  due,
  onChange,
  ...shown
}: {
  id: string;
  draft: CalcDraft;
  /** The zakat on the figures as they are now. */
  due: number;
  money: (n: number) => string;
  onChange: (giving: Giving) => void;
  m: CalcMessages;
  intl?: string;
  className?: string;
}) {
  const [my, saveMy] = useStoredState(MY_KEY, parseMy);
  const now = yearNow(my, draft, due, new Date());
  const { year } = now;
  return (
    <GivenTracker
      {...shown}
      due={year.due}
      value={now.giving.given}
      decimal={draft.decimal}
      currency={draft.currency}
      done={year.closed !== null && !year.changed}
      onChange={(typed) => {
        const next = typeTotal(now, draft, typed, new Date());
        if (now.tidied) saveMy(next.my);
        onChange(next.giving);
      }}
    />
  );
}

// The money field lives in its own small file, so pages that need only it
// do not load the whole calculator.
export { AmountWords, MoneyInput };

function PriceInput(props: {
  id: string;
  label: string;
  currency: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return <MoneyInput {...props} />;
}

function HoldingField({
  field,
  draft,
  currency,
  intl,
  m,
  onAmount,
  onByWeight,
  onGrams,
  onUnit,
  onPurity,
  onPortion,
  onJewellery,
}: {
  field: CalcField;
  draft: CalcDraft;
  currency: string;
  intl: string;
  m: CalcMessages;
  onAmount: (v: string) => void;
  onByWeight: (v: boolean) => void;
  onGrams: (v: string) => void;
  onUnit: (unit: WeightUnit) => void;
  onPurity: (v: string) => void;
  onPortion: (v: string) => void;
  onJewellery: (v: boolean) => void;
}) {
  const id = `calc-${field.key}`;
  const weighKey = field.metal ? (field.key as WeighableKey) : null;
  const byWeight = weighKey ? Boolean(draft.byWeight[weighKey]) : false;
  const purityOptions = purityOptionsFor(weighKey, m);
  const unit = weightUnitOf(draft);
  const text = m.fields[field.key];
  const words = amountInWords(parseAmount(draft.amounts[field.key] ?? "", draft.decimal), intl, currency);
  const explain = useContext(ExplainContext);
  const explainFor = (key: CalcFieldKey): string | null =>
    key === "bank"
      ? (explain?.bank.difference ?? null)
      : key === "gold"
        ? (explain?.gold.difference ?? null)
        : key === "jewellery"
          ? (explain?.jewellery.difference ?? null)
          : key === "longterm"
            ? (explain?.more.difference ?? null)
            : null;

  return (
    <div className="grid grid-cols-1 gap-2.5 py-4 sm:grid-cols-[minmax(0,1fr)_15rem] sm:items-start sm:gap-5 sm:py-5">
      <div>
        <label htmlFor={byWeight ? `${id}-grams` : id} className="text-base font-semibold text-ink">
          {text.label}
        </label>
        <p className="mt-0.5 text-sm leading-relaxed text-sage">{text.hint}</p>
        <Difference label={m.difference} text={explainFor(field.key)} />
        {weighKey ? (
          <button type="button" className={QUIET + " text-sm"} onClick={() => onByWeight(!byWeight)}>
            {byWeight ? m.byValue : m.byWeight}
          </button>
        ) : null}
        {field.key === "jewellery" ? (
          <fieldset className="mt-2">
            <legend className="sr-only">{m.jewelleryQuestion}</legend>
            <div className="grid grid-cols-1 gap-2">
              <Choice name="jewellery-counted" checked={!draft.jewelleryCounted} onChange={() => onJewellery(false)} title={m.jewelleryNo} />
              <Choice name="jewellery-counted" checked={draft.jewelleryCounted} onChange={() => onJewellery(true)} title={m.jewelleryYes} />
            </div>
          </fieldset>
        ) : null}
      </div>

      <div className="space-y-2">
        {byWeight && weighKey ? (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="sr-only" htmlFor={`${id}-grams`}>
                {fmt(unit === "tola" ? m.tolaLabel : m.grams, { label: text.label })}
              </label>
              <div className="relative">
                <input
                  id={`${id}-grams`}
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="0"
                  className="field pe-8 nums"
                  value={draft.grams[weighKey] ?? ""}
                  onChange={(e) => onGrams(e.target.value)}
                />
                <span className="pointer-events-none absolute inset-y-0 end-3 flex items-center text-sm text-sage">
                  {unit === "tola" ? m.tolaUnit : m.gramUnit}
                </span>
              </div>
            </div>
            <div>
              <label className="sr-only" htmlFor={`${id}-purity`}>
                {fmt(m.purity, { label: text.label })}
              </label>
              <select
                id={`${id}-purity`}
                className="field px-2 text-sm"
                value={draft.purity[weighKey] ?? String(purityOptions[0].purity)}
                onChange={(e) => onPurity(e.target.value)}
              >
                {purityOptions.map((k) => (
                  <option key={k.purity} value={String(k.purity)}>
                    {k.label}
                  </option>
                ))}
              </select>
            </div>
            <WeightUnitSwitch unit={unit} onUnit={onUnit} m={m} className="col-span-2" />
          </div>
        ) : (
          <div>
            {/* The currency sits in the box, centred on it, whatever is said under it. */}
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 start-4 flex items-center text-sm text-sage">
                {currency}
              </span>
              <input
                id={id}
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0"
                className="field ps-[3.75rem] nums"
                value={draft.amounts[field.key] ?? ""}
                onChange={(e) => onAmount(e.target.value)}
                aria-describedby={words ? `${id}-words` : undefined}
              />
            </div>
            <AmountWords id={`${id}-words`} words={words} />
          </div>
        )}
        {field.portion ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-sage">
            <label htmlFor={`${id}-portion`}>{m.countedShare}</label>
            <div className="relative w-24 shrink-0">
              <input
                id={`${id}-portion`}
                type="text"
                inputMode="decimal"
                className="field min-h-[44px] py-2 pe-7 nums"
                placeholder={DEFAULT_PORTION_PERCENT[field.portion]}
                value={draft.portions[field.portion] ?? ""}
                onChange={(e) => onPortion(e.target.value)}
              />
              <span className="pointer-events-none absolute inset-y-0 end-3 flex items-center">
                %
              </span>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
