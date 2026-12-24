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
import { BalanceScale } from "@/components/public/BalanceScale";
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
    <details className="mt-2 border-s-2 border-brass/60 ps-3">
      <summary className="cursor-pointer text-xs font-medium text-pine">{label}</summary>
      <p className="mt-1.5 text-xs leading-relaxed text-sage">{text}</p>
    </details>
  );
}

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
          <p className="text-sm text-sage">
            {fmt(currencyWords.amountsIn, { currency: c })} ·{" "}
            <button
              id="calc-change-currency"
              type="button"
              className="inline-flex min-h-[44px] items-center text-pine underline underline-offset-2"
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
            <p className="mt-1 text-xs text-sage">{m.currencyHint}</p>
          </div>

          <div aria-live="polite">
            <p className="text-sm text-ink">
              <span className="label inline">{m.pricesTitle}</span>{" "}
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
              <p className="mt-0.5 text-sm text-ink nums">
                {fmt(m.tolaLine, {
                  gold: money(goldPerGram * TOLA_GRAMS),
                  silver: money(silverPerGram * TOLA_GRAMS),
                })}
              </p>
            ) : null}
            <p className="mt-1 min-h-[1.25rem] text-xs text-sage">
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
                <button
                  type="button"
                  className="inline-flex min-h-[44px] items-center text-pine underline-offset-2 hover:underline"
                  onClick={() => fetchPrices(c)}
                >
                  {draft.pricesAsOf ? m.refreshPrices : m.fetchPrices}
                </button>
              ) : null}
            </p>
          </div>

          <details
            className="group mt-3"
            open={ownPricesOpen}
            onToggle={(e) => setOwnPricesOpen(e.currentTarget.open)}
          >
            <summary className="cursor-pointer text-sm text-pine underline-offset-2 hover:underline">
              {m.enterOwnPrices}
            </summary>
            <p className="mt-2 text-xs leading-relaxed text-sage">{m.pricesLede}</p>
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
        <section aria-labelledby="calc-own" className="card p-4 sm:p-6">
          <p className="eyebrow">{fmt(m.step, { n: 1 })}</p>
          <h2 id="calc-own" className="mt-1 font-serif text-xl text-ink">
            {m.ownTitle}
          </h2>
          <p className="mt-1 text-sm text-sage">{m.ownLede}</p>
          <div className="mt-5 divide-y divide-mist">
            {CALC_FIELDS.filter((f) => COMMON_FIELDS.has(f.key)).map(holding)}
          </div>
          <details
            className="mt-2 border-t border-mist pt-4"
            open={moreOpen}
            onToggle={(e) => setMoreOpen(e.currentTarget.open)}
          >
            <summary className="cursor-pointer">
              <span className="text-sm font-medium text-pine">{m.moreKinds}</span>
              <span className="mt-0.5 block text-xs text-sage">{m.moreKindsHint}</span>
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
        <section aria-labelledby="calc-owe" className="card p-4 sm:p-6">
          <p className="eyebrow">{fmt(m.step, { n: 2 })}</p>
          <h2 id="calc-owe" className="mt-1 font-serif text-xl text-ink">
            {m.oweTitle}
          </h2>
          <p className="mt-1 text-sm text-sage">{m.oweLede}</p>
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
        <details className="card p-4 sm:p-6">
          <summary className="cursor-pointer">
            <span className="font-serif text-lg text-ink">{m.optionsTitle}</span>
            <span className="mt-0.5 block text-sm text-sage">{m.optionsHint}</span>
          </summary>
          <fieldset className="mt-5">
            <legend className="label mb-2">{m.nisabStandard}</legend>
            <div className="mb-2">
              <Difference label={m.difference} text={explain?.nisab.difference} />
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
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
          <fieldset className="mt-6">
            <legend className="label mb-2">{m.yearBasis}</legend>
            <div className="mb-2">
              <Difference label={m.difference} text={m.basisDifference} />
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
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

      {/* Result */}
      <aside
        id="result"
        aria-labelledby="calc-result"
        className="scroll-mt-24 lg:sticky lg:top-24"
      >
        <div className="card border-pine/40 p-4 sm:p-6">
          <p className="eyebrow text-pine" id="calc-result">
            {m.resultLabel}
          </p>
          {!outcome.needsPrices && !empty ? (
            <BalanceScale
              className="my-3"
              net={result.netZakatable}
              nisab={result.nisab}
              money={money}
              labels={{
                you: m.netWealth,
                nisab: draft.standard === "gold" ? m.nisabGold : m.nisabSilver,
              }}
            />
          ) : null}
          <div aria-live="polite" className="mt-1">
            {outcome.needsPrices ? (
              <p className="font-serif text-xl text-ink">
                {draft.standard === "gold" ? m.needsGoldPrice : m.needsSilverPrice}
              </p>
            ) : empty ? (
              <p className="font-serif text-xl text-ink">{m.enterHoldings}</p>
            ) : result.isDue ? (
              <>
                <p className="font-serif text-4xl text-pine nums">{money(result.zakatDue)}</p>
                <p className="mt-2 text-sm text-sage">
                  {fmt(draft.standard === "gold" ? m.dueSummaryGold : m.dueSummarySilver, {
                    rate: formatPercent(result.rate, draft.basis === "solar" ? 3 : 1, intl),
                    net: money(result.netZakatable),
                  })}
                </p>
              </>
            ) : (
              <>
                <p className="font-serif text-2xl text-ink">{m.noneDue}</p>
                <p className="mt-2 text-sm text-sage">
                  {fmt(draft.standard === "gold" ? m.belowSummaryGold : m.belowSummarySilver, {
                    net: money(result.netZakatable),
                    gap: money(Math.abs(result.marginToNisab)),
                    nisab: money(result.nisab),
                  })}
                </p>
              </>
            )}
          </div>

          {!empty ? (
            <dl className="mt-5 space-y-1.5 border-t border-mist pt-4 text-sm">
              {outcome.lines.map((line, i) => (
                <div key={`${line.account ?? line.key}-${i}`} className="flex justify-between gap-3">
                  <dt className="text-sage">
                    {line.account ? m.accounts.kinds[line.account].label : m.fields[line.key].label}
                    {line.currency ? ` (${line.currency})` : ""}
                    {line.zakatablePortion === 0 && line.key === "jewellery" ? (
                      <span className="block text-xs">{m.jewelleryNo}</span>
                    ) : line.zakatablePortion < 1 ? (
                      <span className="block text-xs">
                        {fmt(m.shareOf, {
                          share: formatPercent(line.zakatablePortion, 0, intl),
                          amount: money(line.amount),
                        })}
                      </span>
                    ) : null}
                  </dt>
                  <dd className="text-ink nums">
                    {line.zakatablePortion === 0 ? "—" : money(line.amount * line.zakatablePortion)}
                  </dd>
                </div>
              ))}
              {outcome.needsRates && ratesLooked ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-sage">
                    {m.fields.foreign.label}
                    <span className="block text-xs text-warn">{m.foreign.failed}</span>
                  </dt>
                  <dd className="text-ink">—</dd>
                </div>
              ) : null}
              {outcome.debts > 0 ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-sage">{m.debtsDueNow}</dt>
                  <dd className="text-danger nums">−{money(outcome.debts)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between gap-3 border-t border-mist pt-2 font-medium">
                <dt className="text-ink">{m.netWealth}</dt>
                <dd className="text-ink nums">{money(result.netZakatable)}</dd>
              </div>
              {!outcome.needsPrices ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-sage">
                    {draft.standard === "gold" ? m.nisabGold : m.nisabSilver}
                  </dt>
                  <dd className="text-brassDeep nums">{money(result.nisab)}</dd>
                </div>
              ) : null}
            </dl>
          ) : null}

          {outcome.needsWeightPrice ? (
            <p className="mt-4 text-xs text-warn">{m.weightPriceMissing}</p>
          ) : null}

          {!empty && !outcome.needsPrices ? (
            result.isDue ? (
              <div className="mt-5 border-t border-mist pt-4">
                <p className="text-sm font-medium text-ink">{m.nextTitle}</p>
                <ol className="mt-2 list-decimal space-y-1.5 ps-5 text-sm leading-relaxed text-sage">
                  {m.nextSteps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
                <div className="mt-2 flex flex-col gap-1">
                  {myLink ? (
                    <Link href={localePath(locale, "/my")} className="text-sm font-medium text-pine hover:underline">
                      {myLink} <span aria-hidden className="inline-block rtl:-scale-x-100">→</span>
                    </Link>
                  ) : null}
                  {giveLink ? (
                    <Link href={localePath(locale, "/give")} className="text-sm font-medium text-pine hover:underline">
                      {giveLink} <span aria-hidden className="inline-block rtl:-scale-x-100">→</span>
                    </Link>
                  ) : null}
                </div>
                <GivenThisYear
                  id="calc-given"
                  draft={draft}
                  due={result.zakatDue}
                  money={money}
                  onChange={update}
                  m={m}
                  intl={intl}
                />
              </div>
            ) : (
              <p className="mt-5 border-t border-mist pt-4 text-sm leading-relaxed text-sage">
                {m.belowNext}
              </p>
            )
          ) : null}

          <p className="mt-5 text-xs leading-relaxed text-sage">{m.hawlNote}</p>

          {/* Printing is for a computer; a phone keeps the figures in this browser. */}
          <div className={"mt-5 flex-wrap gap-2 print:hidden " + (empty ? "hidden sm:flex" : "flex")}>
            <button type="button" className="btn-ghost hidden sm:inline-flex" onClick={() => window.print()}>
              {m.print}
            </button>
            {!empty ? (
              <button type="button" className="btn-ghost" onClick={clearAll}>
                {m.clear}
              </button>
            ) : null}
          </div>
        </div>

        {/* Signed in already: the figures go into the ledger they have. */}
        {signedIn ? (
          <div className="mt-6 border border-mist bg-paper/60 p-5 print:hidden">
            <p className="font-serif text-lg text-ink">{m.keepMineTitle}</p>
            <p className="mt-1 text-sm text-sage">{m.keepMineBody}</p>
            <Link href="/assets#from-phone" className="btn-primary mt-4 w-full">
              {m.keepMineCta}
            </Link>
          </div>
        ) : (
          // On a phone, offered once there is something to keep.
          <div className={"mt-6 border border-mist bg-paper/60 p-5 print:hidden " + (empty ? "hidden sm:block" : "")}>
            <p className="font-serif text-lg text-ink">{m.keepTitle}</p>
            <p className="mt-1 text-sm text-sage">{m.keepBody}</p>
            {m.keepNote ? <p className="mt-2 text-xs text-sage">{m.keepNote}</p> : null}
            <Link href="/register?from=calculator" className="btn-primary mt-4 w-full">
              {m.keepCta}
            </Link>
          </div>
        )}
      </aside>

      {/* Phone: the answer stays in view while typing. */}
      {!empty && !outcome.needsPrices ? (
        <a
          href="#result"
          className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between border-t border-mist bg-paper/95 px-5 py-3 backdrop-blur lg:hidden print:hidden"
          style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
        >
          <span className="label">{result.isDue ? m.barDue : m.barBelow}</span>
          <span className="font-serif text-xl text-pine nums">
            {money(result.isDue ? result.zakatDue : 0)}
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
        "flex cursor-pointer gap-3 border px-3 py-2.5 transition " +
        (checked ? "border-pine bg-pine/5" : "border-mist hover:border-sage")
      }
    >
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onChange}
        className="mt-1 accent-[rgb(var(--c-pine))]"
      />
      <span>
        <span className="block text-sm font-medium text-ink">{title}</span>
        {detail ? <span className="block text-xs text-sage">{detail}</span> : null}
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
    <div className={"flex items-center gap-1.5 text-sm " + className} role="group" aria-label={m.weighIn}>
      <span className="text-sage">{m.weighIn}</span>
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
          className={
            "min-h-[44px] min-w-[44px] border px-3 transition " +
            (unit === value ? "border-pine bg-pine/10 font-medium text-pine" : "border-mist text-ink hover:border-sage")
          }
        >
          {label}
        </button>
      ))}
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
  const accepted = (
    <figure className="mt-3 border border-brass/40 bg-brass/5 px-4 py-4 text-center">
      <blockquote lang="ar" dir="rtl" className="quran text-2xl text-pine sm:text-3xl">
        رَبَّنَا تَقَبَّلْ مِنَّا ۖ إِنَّكَ أَنتَ السَّمِيعُ الْعَلِيمُ
      </blockquote>
      <figcaption className="mt-2 text-sm leading-relaxed text-sage">{m.acceptDua}</figcaption>
    </figure>
  );
  if (done) {
    return (
      <div className={className}>
        <p className="text-base font-medium text-ink">{m.allGiven}</p>
        {accepted}
      </div>
    );
  }
  return (
    <details
      className={className}
      open={opened || given > 0}
      onToggle={(e) => setOpened(e.currentTarget.open)}
    >
      <summary className="text-base font-medium text-pine">{m.givenFold}</summary>
      <div className="mt-2 max-w-[15rem]">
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
      <p className="mt-1 text-xs leading-relaxed text-sage">{m.givenHint}</p>
      {given > 0 ? (
        <>
          <div className="mt-3 h-2 overflow-hidden bg-mist" aria-hidden>
            <div className="h-full bg-pine transition-all" style={{ width: `${Math.round(share * 100)}%` }} />
          </div>
          <p className="mt-2 text-sm font-medium text-ink nums" aria-live="polite">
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
    <div className="grid gap-2 py-3 sm:grid-cols-[minmax(0,1fr)_14rem] sm:items-start sm:gap-3 sm:py-4">
      <div>
        <label htmlFor={byWeight ? `${id}-grams` : id} className="text-sm font-medium text-ink">
          {text.label}
        </label>
        <p className="mt-0.5 text-xs leading-relaxed text-sage">{text.hint}</p>
        <Difference label={m.difference} text={explainFor(field.key)} />
        {weighKey ? (
          <button
            type="button"
            className="inline-flex min-h-[44px] items-center text-sm text-pine underline-offset-2 hover:underline"
            onClick={() => onByWeight(!byWeight)}
          >
            {byWeight ? m.byValue : m.byWeight}
          </button>
        ) : null}
        {field.key === "jewellery" ? (
          <fieldset className="mt-2">
            <legend className="sr-only">{m.jewelleryQuestion}</legend>
            <div className="flex flex-col gap-1 text-xs text-ink">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="jewellery-counted"
                  checked={!draft.jewelleryCounted}
                  onChange={() => onJewellery(false)}
                />
                {m.jewelleryNo}
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="jewellery-counted"
                  checked={draft.jewelleryCounted}
                  onChange={() => onJewellery(true)}
                />
                {m.jewelleryYes}
              </label>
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
                <span className="pointer-events-none absolute inset-y-0 end-3 flex items-center text-xs text-sage">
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
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 start-3 flex items-center text-xs text-sage">
              {currency}
            </span>
            <input
              id={id}
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0"
              className="field ps-12 nums"
              value={draft.amounts[field.key] ?? ""}
              onChange={(e) => onAmount(e.target.value)}
              aria-describedby={words ? `${id}-words` : undefined}
            />
            <AmountWords id={`${id}-words`} words={words} />
          </div>
        )}
        {field.portion ? (
          <div className="flex items-center gap-2 text-xs text-sage">
            <label htmlFor={`${id}-portion`}>{m.countedShare}</label>
            <div className="relative w-20">
              <input
                id={`${id}-portion`}
                type="text"
                inputMode="decimal"
                className="field min-h-0 py-1 pe-6 text-sm nums"
                placeholder={DEFAULT_PORTION_PERCENT[field.portion]}
                value={draft.portions[field.portion] ?? ""}
                onChange={(e) => onPortion(e.target.value)}
              />
              <span className="pointer-events-none absolute inset-y-0 end-2 flex items-center">
                %
              </span>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
