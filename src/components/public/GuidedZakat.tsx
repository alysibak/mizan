"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  CALC_FIELDS,
  CALC_STORAGE_KEY,
  FROM_HOME_KEY,
  DEFAULT_PORTION_PERCENT,
  VISITOR_CURRENCY_KEY,
  computeDraft,
  draftIsEmpty,
  emptyDraft,
  inCurrency,
  parseAmount,
  type CalcDraft,
  type CalcFieldKey,
  type WeighableKey,
  weightUnitOf,
  withPrices,
} from "@/lib/calculator";
import { gramsText, nisabGrams, usesTolaNisab } from "@/lib/nisab";
import { formatMoney, formatPercent } from "@/lib/money";
import { readStoredValue, setStoredValue, useHydrated, useStoredValue } from "@/lib/client-store";
import { MY_KEY, comingZakatDay, nextZakatDay, parseMy, zakatDayOf, type ZakatDay } from "@/lib/my-zakat";
import type { Giving } from "@/lib/zakat-year";
import { isRoughStep, perDollarFrom, roughAmounts } from "@/lib/quick-amounts";
import {
  GUIDE_ASSETS,
  GUIDE_KEY,
  GUIDE_STEPS,
  parseGuideState,
  type GuideAlso,
  type GuideAsset,
  type GuideStep,
  type GuideUnsure,
} from "@/lib/guide-state";
import { hawlCalendar } from "@/lib/ics";
import { countStep, track } from "@/lib/analytics";
import { CurrencyOptions } from "@/components/public/VisitorCurrency";
import ShareButton, { type ShareLabels } from "@/components/public/ShareButton";
import { useTodaysRates } from "@/components/public/useTodaysRates";
import ReadAloud from "@/components/ReadAloud";
import EasyCheck from "@/components/EasyCheck";
import ReminderButton from "@/components/ReminderButton";
import NisabLine from "@/components/public/NisabLine";
import { BigFigure } from "@/components/home/Money";
import GoldPicker from "@/components/public/GoldPicker";
import PhoneLink from "@/components/public/PhoneLink";
import {
  IconArrow,
  IconBalance,
  IconCheckCircle,
  IconChevron,
  IconHeart,
  IconReceipt,
  IconYear,
} from "@/components/icons";
import Stepper from "@/components/public/Stepper";
import {
  Choice,
  GivenThisYear,
  MoneyInput,
  WeightUnitSwitch,
  purityOptionsFor,
  storedOrFresh,
  type CalcMessages,
} from "@/components/ZakatCalculator";
import { LOCALE_INFO, fmt, isLocalizedPath, localePath, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages/en";
import { useSignedIn } from "@/components/useSignedIn";
import { HaveTile } from "@/components/HaveTiles";
import ZakatDayTiles from "@/components/ZakatDayTiles";
import { HAVE_KINDS, haveKind, haveNames, isGuideAlso } from "@/lib/have-kinds";

type GuideMessages = Messages["guide"];
type EasyLabels = Messages["common"]["easy"];

// The currency is not a question: it is guessed from the phone and shown
// above every step, with "Change" beside it.
const STEPS = GUIDE_STEPS;
type Step = GuideStep;

/**
 * A picture for each question, so it is recognised before it is read: the
 * same one as its tile on "What do you have?".
 */
const STEP_ICON: Record<Step, (p: { className?: string }) => React.ReactNode> = {
  have: IconCheckCircle,
  cash: haveKind("cash").Icon,
  bank: haveKind("bank").Icon,
  gold: haveKind("gold").Icon,
  jewellery: haveKind("jewellery").Icon,
  silver: haveKind("silver").Icon,
  more: haveKind("more").Icon,
  debts: IconReceipt,
  nisab: IconBalance,
  result: IconCheckCircle,
};

/** Labels for the read-aloud button. */
type Speech = { listen: string; stop: string };

/** The kinds of wealth asked about one step each, picked first as pictures. */
const ASSET_STEPS = GUIDE_ASSETS;
type AssetStep = GuideAsset;
/** The steps that ask for an amount someone may not know. */
type Unsure = GuideUnsure;
const isUnsure = (step: string): step is Unsure => step === "debts" || (ASSET_STEPS as readonly string[]).includes(step);
const isAssetStep = (s: Step): s is AssetStep => (ASSET_STEPS as readonly string[]).includes(s);

/**
 * The rest of what someone may have, which other pages answer better: picked
 * here too, so the answer can point to them. Their words are in
 * `m.have.also` and `m.result.also`; their pictures and pages are in the one
 * list of kinds (`have-kinds.ts`).
 */
type Also = GuideAlso;
const ALSO: {
  key: Also;
  Icon: (p: { className?: string }) => React.ReactNode;
  href: string;
}[] = HAVE_KINDS.flatMap((k) => (isGuideAlso(k.value) && k.href ? [{ key: k.value, Icon: k.Icon, href: k.href }] : []));

/** The rarer kinds of wealth, asked about together in one step. */
const MORE_FIELDS: readonly CalcFieldKey[] = haveKind("more").fields;

/** The fineness most often worn: 22 karat for jewellery, pure for savings. */
const DEFAULT_PURITY: Record<WeighableKey, string> = {
  gold: "0.999",
  jewellery: "0.916",
  silver: "0.999",
};

/** "Put Mizan on your phone", in the page's language. */
export interface PhoneLabels {
  label: string;
  body: string;
  /** Reminders that pop up on the phone. */
  reminders: Messages["common"]["reminders"];
  /** The link to My zakat, for those not signed in. */
  my: string;
  /** The link to where to give it. */
  give: string;
}

/**
 * Zakat one question at a time, each step saying what to count and why, and
 * the choices scholars differ on explained where they come up. The figures
 * are the calculator's own draft, so either can pick up where the other left.
 */
export default function GuidedZakat({
  m,
  calc,
  speech,
  share,
  easy,
  phone,
  neighbours = false,
  locale,
  inEnglish,
}: {
  m: GuideMessages;
  calc: CalcMessages;
  speech: Speech;
  share: ShareLabels;
  easy: EasyLabels;
  /** "Put Mizan on your phone", offered with the answer. */
  phone: PhoneLabels;
  /** Real needs near you are listed (English for now). */
  neighbours?: boolean;
  locale: Locale;
  /** After a link to a page in English only: "" in English. */
  inEnglish: string;
}) {
  const hydrated = useHydrated();
  if (!hydrated) {
    return (
      <Guide
        key="server"
        initial={emptyDraft()}
        live={false}
        m={m}
        calc={calc}
        speech={speech}
        share={share}
        easy={easy}
        phone={phone}
        neighbours={neighbours}
        locale={locale}
        inEnglish={inEnglish}
      />
    );
  }
  return (
    <Guide
      key="client"
      initial={storedOrFresh(null, LOCALE_INFO[locale].intl)}
      live
      m={m}
      calc={calc}
      speech={speech}
      share={share}
      easy={easy}
      phone={phone}
      neighbours={neighbours}
      locale={locale}
      inEnglish={inEnglish}
    />
  );
}

function Guide({
  initial,
  live,
  m,
  calc,
  speech,
  share,
  easy,
  phone,
  neighbours = false,
  locale,
  inEnglish,
}: {
  initial: CalcDraft;
  live: boolean;
  m: GuideMessages;
  calc: CalcMessages;
  speech: Speech;
  share: ShareLabels;
  easy: EasyLabels;
  /** "Put Mizan on your phone", offered with the answer. */
  phone: PhoneLabels;
  /** Real needs near you are listed (English for now). */
  neighbours?: boolean;
  locale: Locale;
  /** After a link to a page in English only: "" in English. */
  inEnglish: string;
}) {
  const intl = LOCALE_INFO[locale].intl;
  const [draft, setDraft] = useState<CalcDraft>(initial);
  // Where they were last time, and what they tapped: kept in this browser,
  // so coming back opens the same question, or the answer itself.
  const [kept] = useState(() => (live ? parseGuideState(readStoredValue(GUIDE_KEY)) : null));
  // The step they are on, by name, so a step appearing or going (the nisab
  // question once prices arrive) never moves them.
  const [current, setCurrent] = useState<Step>(() => {
    if (!live) return "have";
    const hasFigures = !draftIsEmpty(initial);
    const asked = new URLSearchParams(window.location.search);
    // From the home page: "See my answer", or "Change my answers".
    if (asked.has("answer") && hasFigures) return "result";
    if (asked.has("change")) return "cash";
    if (!kept) return "have";
    // An answer with no figures left behind it is no answer: start again.
    return kept.at === "result" && !hasFigures ? "have" : kept.at;
  });
  const typedPrices = Boolean(initial.goldPrice || initial.silverPrice) && !initial.pricesAsOf;
  const autoFetch = live && !typedPrices;
  const [prices, setPrices] = useState<"idle" | "loading" | "ok" | "error">(
    autoFetch ? "loading" : "idle",
  );
  const requested = useRef<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const card = useRef<HTMLElement>(null);
  const moved = useRef(false);
  const outcome = useMemo(() => computeDraft(draft), [draft]);
  const ratesLooked = useTodaysRates(draft, live, setDraft);
  // What they said they have; nothing picked asks about everything.
  // Kept from last time, with anything their figures hold since (added in
  // the calculator, say), so no figure is skipped over. Nothing picked still
  // means "ask about everything".
  const [have, setHave] = useState<Set<AssetStep>>(() => {
    const held = ASSET_STEPS.filter((k) => holds(initial, k));
    if (!kept) return new Set(held);
    return new Set(kept.have.length ? [...kept.have, ...held] : []);
  });
  const [also, setAlso] = useState<Set<Also>>(() => new Set(kept?.also));
  // Each tile's name, from the one list of kinds.
  const names = useMemo(() => haveNames({ guide: m, calc }), [m, calc]);
  const [pickCurrency, setPickCurrency] = useState(false);
  // Amounts they said they were not sure of: kept as guesses, and named in the answer.
  const [guessed, setGuessed] = useState<Set<Unsure>>(() => new Set(kept?.guessed));
  const [unsureOpen, setUnsureOpen] = useState<Unsure | null>(null);
  // One US dollar in their money, from today's prices: sizes the rough amounts.
  const [perDollar, setPerDollar] = useState<number | null>(null);
  // The question whose "What to count" is open, if any.
  const [helpFor, setHelpFor] = useState<Step | null>(null);
  // Arrived from the home page's box: its number is already under cash.
  const [fromHome] = useState(() => {
    if (!live) return false;
    try {
      return sessionStorage.getItem(FROM_HOME_KEY) === "1";
    } catch {
      return false;
    }
  });
  // Said once: coming back to the guide later starts as usual.
  useEffect(() => {
    countStep("guide");
    try {
      sessionStorage.removeItem(FROM_HOME_KEY);
    } catch {
      /* nothing kept, nothing to clear */
    }
  }, []);
  const goldPerGram = parseAmount(draft.goldPrice, draft.decimal);
  const silverPerGram = parseAmount(draft.silverPrice, draft.decimal);
  // The nisab question is only a question when today's prices are missing:
  // otherwise silver is used, and the answer offers gold.
  const pricesKnown = goldPerGram > 0 && silverPerGram > 0;
  const steps = STEPS.filter((s) =>
    isAssetStep(s) ? have.size === 0 || have.has(s) : s === "nisab" ? !pricesKnown : true,
  );
  // The list can change under the visitor (prices arrive, a picture is
  // untapped): a step no longer in it gives way to the next one that is.
  const step: Step = steps.includes(current)
    ? current
    : (STEPS.slice(STEPS.indexOf(current)).find((s) => steps.includes(s)) ?? "result");
  const at = steps.indexOf(step);
  const c = draft.currency;
  const money = (n: number) => formatMoney(n, c, intl);

  function update(patch: Partial<CalcDraft>) {
    setDraft((d) => ({ ...d, ...patch }));
  }
  function updateIn<K extends "amounts" | "byWeight" | "grams" | "purity" | "portions">(
    key: K,
    patch: CalcDraft[K],
  ) {
    setDraft((d) => ({ ...d, [key]: { ...d[key], ...patch } }));
  }

  async function loadPrices(currency: string) {
    requested.current = currency;
    const res = await fetch(`/api/metals?currency=${encodeURIComponent(currency)}`).catch(
      () => null,
    );
    const data = (await res?.json().catch(() => null)) as {
      goldPricePerGram?: number;
      silverPricePerGram?: number;
      perDollar?: number;
      asOf?: string;
    } | null;
    if (requested.current !== currency) return;
    const { goldPricePerGram: gold, silverPricePerGram: silver } = data ?? {};
    if (!res?.ok || !data || !gold || !silver) {
      setPrices("error");
      return;
    }
    setDraft((d) =>
      d.currency === currency ? withPrices(d, { gold, silver, asOf: data.asOf ?? new Date().toISOString() }) : d,
    );
    setPerDollar(typeof data.perDollar === "number" && data.perDollar > 0 ? data.perDollar : null);
    setPrices("ok");
  }

  // Today's prices, unless the visitor typed their own before.
  useEffect(() => {
    if (autoFetch) void Promise.resolve(initial.currency).then(loadPrices);
    // Only on mount: later fetches follow a currency change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The same draft the calculator keeps, so each picks up the other's figures.
  useEffect(() => {
    if (!live) return;
    try {
      localStorage.setItem(CALC_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      /* private mode or storage full: the guide still works */
    }
  }, [draft, live]);

  // Where they are and what they tapped, so the guide (and the home page)
  // can pick up here next time.
  const shownTotal = steps.length - 1;
  useEffect(() => {
    if (!live) return;
    try {
      localStorage.setItem(
        GUIDE_KEY,
        JSON.stringify({
          at: step,
          n: at + 1,
          total: shownTotal,
          have: [...have],
          also: [...also],
          guessed: [...guessed],
        }),
      );
    } catch {
      /* private mode or storage full: the guide still works */
    }
  }, [live, step, at, shownTotal, have, also, guessed]);

  // Arrived with "?answer" or "?change" from the home page: done with it, so
  // a reload later opens wherever they have got to.
  useEffect(() => {
    if (!live || !window.location.search) return;
    const asked = new URLSearchParams(window.location.search);
    if (!asked.has("answer") && !asked.has("change")) return;
    asked.delete("answer");
    asked.delete("change");
    const rest = asked.toString();
    window.history.replaceState(null, "", window.location.pathname + (rest ? `?${rest}` : ""));
  }, [live]);

  // Each new step is announced by moving focus to its question, and brought
  // to the top of the screen so the question and its buttons are in view
  // rather than the page's introduction.
  useEffect(() => {
    if (!moved.current) return;
    heading.current?.focus({ preventScroll: true });
    card.current?.scrollIntoView({ block: "start" });
  }, [current]);

  // Counted when reached by answering, not when coming back to see it.
  const reached = useRef(false);
  useEffect(() => {
    if (step !== "result" || reached.current || !moved.current) return;
    reached.current = true;
    track("Guided");
    countStep("answer");
  }, [step]);

  function go(to: number) {
    moved.current = true;
    setCurrent(steps[Math.max(0, Math.min(steps.length - 1, to))]);
  }

  function toggle<T>(set: Set<T>, key: T): Set<T> {
    const next = new Set(set);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    return next;
  }

  function changeCurrency(currency: string) {
    setDraft((d) => inCurrency(d, currency));
    setPerDollar(null);
    setPrices("loading");
    void loadPrices(currency);
    setStoredValue(VISITOR_CURRENCY_KEY, currency);
  }

  function typePrice(patch: Partial<CalcDraft>) {
    requested.current = null;
    setPrices("idle");
    update({ ...patch, pricesAsOf: null });
  }

  /** "I don't have this": clear what this step holds, then move on. */
  function skip() {
    if (step === "cash" || step === "bank") updateIn("amounts", { [step]: "" });
    if (step === "gold" || step === "jewellery" || step === "silver") {
      updateIn("amounts", { [step]: "" });
      updateIn("grams", { [step]: "" });
    }
    if (step === "more") {
      updateIn("amounts", Object.fromEntries(MORE_FIELDS.map((k) => [k, ""])));
    }
    if (step === "debts") update({ debts: "" });
    if (isUnsure(step)) {
      const next = new Set(guessed);
      next.delete(step);
      setGuessed(next);
    }
    go(at + 1);
  }

  // Rupees and taka are reckoned by the tola weights (nisabGrams).
  const weights = nisabGrams(c);
  const silverNisab = weights.silver * silverPerGram;
  const goldNisab = weights.gold * goldPerGram;
  const counted = outcome.lines.reduce((sum, l) => sum + l.amount * l.zakatablePortion, 0);
  const lineValue = (key: CalcFieldKey) =>
    outcome.lines.find((l) => l.key === key)?.amount ?? 0;
  // "I don't have this" only where they have not just said they do: a kind
  // of wealth they tapped on "What do you have?" is not offered a way out.
  const skippable = ["cash", "bank", "gold", "jewellery", "silver", "more", "debts"].includes(step);
  const offerSkip = skippable && !(isAssetStep(step) && have.has(step));
  const total = steps.length - 1;
  // Round amounts to tap on the money questions, sized to their currency.
  const rough = isRoughStep(step) ? roughAmounts(step, perDollarFrom(perDollar, goldPerGram)) : [];
  const whole = (n: number) => formatMoney(n, c, intl, { whole: true });

  /** A rough amount tapped: it fills the box, and is kept as a guess. */
  function pickRough(n: number) {
    if (step === "debts") update({ debts: String(n) });
    else if (step === "cash" || step === "bank") updateIn("amounts", { [step]: String(n) });
    if (isUnsure(step)) {
      setGuessed(new Set(guessed).add(step));
      setUnsureOpen(step);
    }
  }

  function weighable(key: WeighableKey) {
    const byWeight = draft.byWeight[key] ?? !draft.amounts[key];
    const options = purityOptionsFor(key, calc);
    const value = lineValue(key);
    return (
      <div className="mt-6 space-y-5">
        <div className="segmented" role="group" aria-label={calc.fields[key].label}>
          {(
            [
              [true, m.byWeight],
              [false, m.byValue],
            ] as const
          ).map(([weight, label]) => (
            <button
              key={label}
              type="button"
              aria-pressed={byWeight === weight}
              onClick={() => updateIn("byWeight", { [key]: weight })}
              className="segment"
            >
              {label}
            </button>
          ))}
        </div>
        {byWeight ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label mb-1.5" htmlFor={`guide-${key}-grams`}>
                {weightUnitOf(draft) === "tola" ? m.tolaWeight : m.grams}
              </label>
              <input
                id={`guide-${key}-grams`}
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0"
                className="field text-lg nums"
                value={draft.grams[key] ?? ""}
                onChange={(e) => {
                  updateIn("byWeight", { [key]: true });
                  updateIn("grams", { [key]: e.target.value });
                  if (!draft.purity[key]) updateIn("purity", { [key]: DEFAULT_PURITY[key] });
                  // A weight is read in the unit it was typed in, whatever the currency later.
                  if (!draft.weightUnit) update({ weightUnit: weightUnitOf(draft) });
                }}
              />
              <WeightUnitSwitch
                unit={weightUnitOf(draft)}
                onUnit={(unit) => update({ weightUnit: unit })}
                m={calc}
                className="mt-2"
              />
              {key !== "silver" ? <p className="mt-1 text-sm text-sage">{m.tolaHint}</p> : null}
            </div>
            <div>
              <label className="label mb-1.5" htmlFor={`guide-${key}-purity`}>
                {m.karat}
              </label>
              <select
                id={`guide-${key}-purity`}
                className="field"
                value={draft.purity[key] ?? DEFAULT_PURITY[key]}
                onChange={(e) => updateIn("purity", { [key]: e.target.value })}
              >
                {options.map((o) => (
                  <option key={o.purity} value={String(o.purity)}>
                    {o.label}
                  </option>
                ))}
              </select>
              {key !== "silver" ? <p className="mt-1 text-sm text-sage">{m.karatHint}</p> : null}
            </div>
            {key !== "silver" ? (
              <div className="sm:col-span-2">
                <GoldPicker
                  m={m.picker}
                  unit={weightUnitOf(draft)}
                  unitLabel={weightUnitOf(draft) === "tola" ? calc.tolaUnit : calc.gramUnit}
                  onUse={(weight) => {
                    updateIn("byWeight", { [key]: true });
                    updateIn("grams", { [key]: weight });
                    if (!draft.purity[key]) updateIn("purity", { [key]: DEFAULT_PURITY[key] });
                    if (!draft.weightUnit) update({ weightUnit: weightUnitOf(draft) });
                  }}
                />
              </div>
            ) : null}
          </div>
        ) : (
          <div className="max-w-xs">
            <MoneyInput
              id={`guide-${key}`}
              label={m.value}
              currency={c}
              intl={intl}
              decimal={draft.decimal}
              value={draft.amounts[key] ?? ""}
              onChange={(v) => {
                updateIn("byWeight", { [key]: false });
                updateIn("amounts", { [key]: v });
              }}
            />
          </div>
        )}
        {byWeight && value > 0 ? (
          <p className="text-base text-ink nums" aria-live="polite">
            {fmt(m.worth, { amount: money(value) })}
          </p>
        ) : null}
      </div>
    );
  }

  let title: string;
  let body: ReactNode = null;
  let difference: string | null = null;
  let fields: ReactNode = null;

  switch (step) {
    case "have":
      title = m.have.title;
      body = fromHome && draft.amounts.cash
        ? fmt(m.have.fromHome, { amount: money(parseAmount(draft.amounts.cash, draft.decimal)) })
        : fmt(m.have.body, { next: m.next });
      fields = (
        <>
          <p className="mt-3 border-s-2 border-brass/60 ps-4 text-sm text-ink">{m.have.yours}</p>
          {/* The one list of kinds, as setup and What I own show it too. */}
          <ul className="fit-grid mt-6 gap-y-2.5 [--fit-gap:0.625rem]">
            {HAVE_KINDS.map(({ value, Icon }) => {
              const pick = value;
              return isGuideAlso(pick) ? (
                <HaveTile
                  key={pick}
                  on={also.has(pick)}
                  label={names[pick]}
                  Icon={Icon}
                  onClick={() => setAlso((a) => toggle(a, pick))}
                />
              ) : (
                <HaveTile
                  key={pick}
                  on={have.has(pick)}
                  label={names[pick]}
                  Icon={Icon}
                  onClick={() => setHave((h) => toggle(h, pick))}
                />
              );
            })}
          </ul>
        </>
      );
      break;
    case "cash":
    case "bank":
      title = m.steps[step].title;
      body = m.steps[step].body;
      difference = step === "bank" ? m.steps.bank.difference : null;
      fields = (
        <BigAmount
          id={`guide-${step}`}
          label={title}
          currency={c}
          intl={intl}
          decimal={draft.decimal}
          value={draft.amounts[step] ?? ""}
          onChange={(v) => updateIn("amounts", { [step]: v })}
          rough={rough}
          roughLabel={m.rough}
          money={whole}
          onRough={pickRough}
        />
      );
      break;
    case "gold":
    case "silver":
      title = m.steps[step].title;
      body = m.steps[step].body;
      difference = step === "gold" ? m.steps.gold.difference : null;
      fields = weighable(step);
      break;
    case "jewellery":
      title = m.steps.jewellery.title;
      body = m.steps.jewellery.body;
      difference = m.steps.jewellery.difference;
      // Whether it counts comes first: it decides what the weight is for,
      // and below the weighing it went unseen.
      fields = (
        <>
          <fieldset>
            <legend className="text-base font-semibold text-ink">{m.steps.jewellery.question}</legend>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              <Choice
                name="guide-jewellery"
                checked={draft.jewelleryCounted}
                onChange={() => update({ jewelleryCounted: true })}
                title={calc.jewelleryYes}
                detail=""
              />
              <Choice
                name="guide-jewellery"
                checked={!draft.jewelleryCounted}
                onChange={() => update({ jewelleryCounted: false })}
                title={calc.jewelleryNo}
                detail=""
              />
            </div>
            <p className="mt-2 text-sm text-sage">{m.steps.jewellery.notSure}</p>
          </fieldset>
          <div className="mt-6">{weighable("jewellery")}</div>
        </>
      );
      break;
    case "more":
      title = m.steps.more.title;
      body = m.steps.more.body;
      difference = m.steps.more.difference;
      fields = <MoreKinds draft={draft} calc={calc} currency={c} intl={intl} updateIn={updateIn} />;
      break;
    case "debts":
      title = m.steps.debts.title;
      body = m.steps.debts.body;
      difference = m.steps.debts.difference;
      fields = (
        <BigAmount
          id="guide-debts"
          label={title}
          currency={c}
          intl={intl}
          decimal={draft.decimal}
          value={draft.debts}
          onChange={(v) => update({ debts: v })}
          rough={rough}
          roughLabel={m.rough}
          money={whole}
          onRough={pickRough}
        />
      );
      break;
    case "nisab":
      title = m.steps.nisab.title;
      body = m.steps.nisab.body;
      difference = m.steps.nisab.difference;
      fields = (
        <>
          {!(silverPerGram > 0) || !(goldPerGram > 0) ? (
            <div className="mt-5">
              <p className="text-sm text-ink">{m.steps.nisab.prices}</p>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <MoneyInput
                  id="guide-gold-price"
                  label={calc.goldPerGram}
                  currency={c}
                  value={draft.goldPrice}
                  onChange={(v) => typePrice({ goldPrice: v })}
                />
                <MoneyInput
                  id="guide-silver-price"
                  label={calc.silverPerGram}
                  currency={c}
                  value={draft.silverPrice}
                  onChange={(v) => typePrice({ silverPrice: v })}
                />
              </div>
            </div>
          ) : null}
          <fieldset className="mt-6">
            <legend className="sr-only">{calc.nisabStandard}</legend>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <Choice
                name="guide-standard"
                checked={draft.standard === "silver"}
                onChange={() => update({ standard: "silver" })}
                title={fmt(calc.silverTitle, { grams: gramsText(weights.silver, intl) })}
                detail={
                  silverNisab > 0
                    ? fmt(calc.silverDetailWithValue, { amount: money(silverNisab) })
                    : calc.silverDetail
                }
              />
              <Choice
                name="guide-standard"
                checked={draft.standard === "gold"}
                onChange={() => update({ standard: "gold" })}
                title={fmt(calc.goldTitle, { grams: gramsText(weights.gold, intl) })}
                detail={goldNisab > 0 ? money(goldNisab) : calc.goldDetail}
              />
            </div>
            {usesTolaNisab(c) ? (
              <p className="mt-2 text-sm leading-relaxed text-sage">
                {fmt(calc.tolaNisab, {
                  silver: gramsText(weights.silver, intl),
                  gold: gramsText(weights.gold, intl),
                })}
              </p>
            ) : null}
          </fieldset>
        </>
      );
      break;
    case "result":
      title = outcome.needsPrices
        ? draft.standard === "gold"
          ? calc.needsGoldPrice
          : calc.needsSilverPrice
        : outcome.result.isDue
          ? fmt(m.result.due, { amount: money(outcome.result.zakatDue) })
          : m.result.none;
      fields = outcome.needsPrices ? null : (
        <Result
          headingRef={heading}
          speech={speech}
          sentence={title}
          also={also}
          inEnglish={inEnglish}
          onStandard={(standard) => update({ standard })}
          onJewellery={(jewelleryCounted) => update({ jewelleryCounted })}
          m={m}
          calc={calc}
          locale={locale}
          draft={draft}
          counted={counted}
          outcome={outcome}
          money={money}
          onChange={() => go(1)}
          onGiven={update}
          ratesMissing={outcome.needsRates && ratesLooked}
          share={share}
          easy={easy}
          phone={phone}
          neighbours={neighbours}
          guessed={[...guessed].map((k) =>
            k === "more" ? m.have.more : k === "debts" ? calc.debtsDueNow : calc.fields[k].label,
          )}
        />
      );
      break;
  }

  const Icon = STEP_ICON[step];
  // What "Listen" reads: the question and why it is asked, or the answer and what to do.
  const spoken =
    step === "result"
      ? [title, ...(outcome.result.isDue && !outcome.needsPrices ? calc.nextSteps : [])].join(". ")
      : [title, typeof body === "string" ? body : ""].filter(Boolean).join(". ");
  // A question about an amount shows only the question and its box; what to
  // count, and the differences scholars or banks make, are one tap away (and
  // read out by Listen).
  const folded = isUnsure(step) && Boolean(body || difference);
  const helpOpen = folded && helpFor === step;
  // Not knowing an amount is common: a tip for this kind of wealth, and the
  // amount kept as a guess, named again in the answer.
  const guessNote = isUnsure(step) && (unsureOpen === step || guessed.has(step));
  const answered = step === "result" && !outcome.needsPrices;

  return (
    // No card: the question is the screen. On a phone it fills the screen, so
    // Back and Next sit at its foot, under the thumb.
    <section
      ref={card}
      aria-labelledby="guide-step"
      className={"scroll-mt-20 " + (answered ? "" : "flex flex-col max-sm:flex-1")}
    >
      {step !== "result" ? (
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            {/* Where they are, said plainly, and a row of short segments that fills as they go. */}
            <p className="text-label font-semibold text-ink nums">{fmt(m.stepOf, { n: at + 1, total })}</p>
            <p className="text-sm text-sage">
              {fmt(m.amountsIn, { currency: c })} ·{" "}
              <button
                id="guide-change-currency"
                type="button"
                className="inline-flex min-h-[44px] items-center font-semibold text-pine underline decoration-pine/40 decoration-1 underline-offset-[0.25em] hover:decoration-pine"
                aria-expanded={pickCurrency}
                onClick={() => setPickCurrency((p) => !p)}
              >
                {m.changeCurrency}
              </button>
            </p>
          </div>
          <Stepper n={at + 1} total={total} className="mt-1" />
          {pickCurrency ? (
            <div className="mt-4 sm:max-w-sm">
              <label className="sr-only" htmlFor="guide-currency">
                {calc.yourCurrency}
              </label>
              <select
                id="guide-currency"
                className="field text-base"
                value={c}
                onChange={(e) => {
                  changeCurrency(e.target.value);
                  setPickCurrency(false);
                }}
              >
                <CurrencyOptions value={c} locale={locale} />
              </select>
            </div>
          ) : null}
          {/* Without today's prices, the minimum is asked for before the answer. */}
          {prices === "error" && at === 0 ? (
            <p className="mt-3 text-sm text-sage" role="status">
              {m.steps.currency.unavailable}
            </p>
          ) : null}
        </div>
      ) : null}

      {answered ? (
        // The answer draws its own heading: the zakat itself, large.
        fields
      ) : (
        <>
          {/* The question, start-aligned, under the same small picture as its tile. */}
          <div className={step === "result" ? "" : "mt-8 sm:mt-10"}>
            {step !== "have" && step !== "result" ? <Icon className="mb-3 h-8 w-8 text-pine" /> : null}
            <h2
              id="guide-step"
              ref={heading}
              tabIndex={-1}
              className="font-serif text-h1 leading-[1.15] text-ink outline-none sm:text-h1-lg"
            >
              {title}
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-6">
              {folded ? (
                <button
                  type="button"
                  aria-expanded={helpOpen}
                  onClick={() => setHelpFor(helpOpen ? null : step)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-label font-semibold text-pine hover:text-ink"
                >
                  {m.help}
                  <IconChevron className={"h-4 w-4 transition-transform duration-200 " + (helpOpen ? "rotate-180" : "")} />
                </button>
              ) : null}
              <ReadAloud text={spoken} lang={locale} listen={speech.listen} stop={speech.stop} withLabel />
            </div>
          </div>
          {helpOpen ? (
            <div className="mt-2 max-w-prose space-y-3 border-s-2 border-brass/60 ps-4 text-base text-sage">
              {body ? <p>{body}</p> : null}
              {difference ? <p>{difference}</p> : null}
            </div>
          ) : !folded ? (
            <>
              {body ? <p className="mt-2 max-w-prose text-base text-sage">{body}</p> : null}
              {difference ? (
                <details className="group mt-4 max-w-prose">
                  <summary className="inline-flex min-h-[44px] cursor-pointer list-none items-center gap-1.5 text-label font-semibold text-pine [&::-webkit-details-marker]:hidden">
                    {m.difference}
                    <IconChevron className="h-4 w-4 transition-transform duration-200 group-open:rotate-180" />
                  </summary>
                  <p className="mt-1 border-s-2 border-brass/60 ps-4 text-base text-sage">{difference}</p>
                </details>
              ) : null}
            </>
          ) : null}
        </>
      )}

      {step === "result" ? (
        // Without the prices, there is no answer yet: back to where they are asked.
        outcome.needsPrices ? (
          <div className="mt-6">
            <button type="button" className="btn-primary px-8" onClick={() => go(at - 1)}>
              {m.back}
            </button>
          </div>
        ) : null
      ) : (
        // A form, so the keyboard's own Go key does what Next does.
        <form
          noValidate
          className="flex flex-col max-sm:flex-1"
          onSubmit={(e) => {
            e.preventDefault();
            go(at + 1);
          }}
          onKeyDown={nextBoxOnEnter}
        >
          {fields}

          {guessNote ? (
            <div className="mt-6 max-w-prose space-y-1.5 border-s-2 border-brass ps-4" role="note">
              <p className="flex flex-wrap items-center gap-x-4 text-base">
                <span className="font-semibold text-brassDeep">✓ {m.guess.marked}</span>
                <button
                  type="button"
                  className="inline-flex min-h-[44px] items-center text-label font-semibold text-pine underline decoration-pine/40 decoration-1 underline-offset-[0.25em] hover:decoration-pine"
                  onClick={() => {
                    const next = new Set(guessed);
                    next.delete(step);
                    setGuessed(next);
                    setUnsureOpen(null);
                  }}
                >
                  {m.guess.undo}
                </button>
              </p>
              <p className="text-base text-ink">{m.unsure[step]}</p>
              {/* With amounts to tap, the tap was the guess; without them, a guess is typed. */}
              {rough.length ? null : <p className="text-base text-sage">{m.guess.tip}</p>}
            </div>
          ) : null}

          {/* The other answers to the question: not sure (where there are no
              amounts to tap), or none. */}
          {skippable && ((isUnsure(step) && !rough.length && !guessNote) || offerSkip) ? (
            <div className="mt-5 flex flex-wrap items-center gap-x-8">
              {isUnsure(step) && !rough.length && !guessNote ? (
                <button
                  type="button"
                  className="inline-flex min-h-[44px] items-center text-label font-semibold text-pine underline decoration-pine/40 decoration-1 underline-offset-[0.25em] hover:decoration-pine"
                  onClick={() => {
                    setGuessed(new Set(guessed).add(step));
                    setUnsureOpen(step);
                  }}
                >
                  {m.notSure}
                </button>
              ) : null}
              {offerSkip ? (
                <button
                  type="button"
                  className="inline-flex min-h-[44px] items-center text-label font-semibold text-pine underline decoration-pine/40 decoration-1 underline-offset-[0.25em] hover:decoration-pine"
                  onClick={skip}
                >
                  {m.skip}
                </button>
              ) : null}
            </div>
          ) : null}

          {/* Back and Next stay under the thumb on a phone, however long the
              question; on a wider screen they end the question. */}
          <div className="min-h-8 flex-1 sm:hidden" aria-hidden />
          <div className="bottom-bar bottom-bar-inline -mx-gutter flex gap-3 sm:mx-0 sm:mt-10">
            {at > 0 ? (
              <button type="button" className="btn-ghost min-h-[52px] shrink-0 px-5 md:min-h-[48px]" onClick={() => go(at - 1)}>
                {m.back}
              </button>
            ) : null}
            <button type="submit" className="btn-primary min-w-0 flex-1 px-6 sm:min-w-[12rem] sm:flex-none">
              {steps[at + 1] === "result" ? m.seeResult : m.next}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

/**
 * Enter in a box with another box after it, on the same question, moves to
 * that box; in the last box it answers the question, as Next does.
 */
function nextBoxOnEnter(e: React.KeyboardEvent<HTMLFormElement>) {
  if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
  const from = e.target;
  if (!(from instanceof HTMLInputElement) || from.type === "checkbox" || from.type === "radio") return;
  const boxes = Array.from(
    e.currentTarget.querySelectorAll<HTMLInputElement>("input:not([type=checkbox]):not([type=radio]):not([type=hidden])"),
  ).filter((box) => !box.disabled && box.offsetParent !== null);
  const at = boxes.indexOf(from);
  if (at >= 0 && at < boxes.length - 1) {
    e.preventDefault();
    boxes[at + 1].focus();
  }
}

/** Whether a draft already holds something for this kind of wealth. */
function holds(draft: CalcDraft, key: AssetStep): boolean {
  if (key === "more") return MORE_FIELDS.some((k) => Boolean(draft.amounts[k]));
  if (key === "cash" || key === "bank") return Boolean(draft.amounts[key]);
  return Boolean(draft.amounts[key] || draft.grams[key]);
}

/**
 * A question about an amount of money: one large box, and round amounts to
 * tap for anyone who does not know the figure. A tapped amount is a guess.
 */
function BigAmount({
  id,
  label,
  currency,
  intl,
  decimal,
  value,
  onChange,
  rough,
  roughLabel,
  money,
  onRough,
}: {
  id: string;
  /** The question itself, which names the box for screen readers. */
  label: string;
  currency: string;
  intl: string;
  decimal: CalcDraft["decimal"];
  value: string;
  onChange: (v: string) => void;
  rough: number[];
  roughLabel: string;
  money: (n: number) => string;
  onRough: (n: number) => void;
}) {
  const typed = parseAmount(value, decimal);
  return (
    <div className="mt-6">
      <MoneyInput big id={id} label={label} currency={currency} intl={intl} decimal={decimal} value={value} onChange={onChange} />
      {rough.length ? (
        <div className="mt-6" role="group" aria-labelledby={`${id}-rough`}>
          <p id={`${id}-rough`} className="text-label text-sage">
            {roughLabel}
          </p>
          <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {rough.map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={typed === n}
                onClick={() => onRough(n)}
                className={"tile min-h-[56px] justify-center px-4 py-3 pe-9 nums " + (typed === n ? "tile-on" : "")}
              >
                {money(n)}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function MoreKinds({
  draft,
  calc,
  currency,
  intl,
  updateIn,
}: {
  draft: CalcDraft;
  calc: CalcMessages;
  currency: string;
  intl: string;
  updateIn: <K extends "amounts" | "portions">(key: K, patch: CalcDraft[K]) => void;
}) {
  const [ticked, setTicked] = useState<Set<CalcFieldKey>>(
    () => new Set(MORE_FIELDS.filter((k) => draft.amounts[k])),
  );
  return (
    <ul className="mt-6 divide-y divide-mist border-y border-mist">
      {MORE_FIELDS.map((key) => {
        const field = CALC_FIELDS.find((f) => f.key === key)!;
        const on = ticked.has(key);
        return (
          <li key={key} className="py-3.5">
            <label className="flex min-h-[44px] cursor-pointer items-start gap-3.5">
              <input
                type="checkbox"
                className="mt-0.5 h-5 w-5 shrink-0 accent-[rgb(var(--c-pine))]"
                checked={on}
                onChange={(e) => {
                  const next = new Set(ticked);
                  if (e.target.checked) next.add(key);
                  else {
                    next.delete(key);
                    updateIn("amounts", { [key]: "" });
                  }
                  setTicked(next);
                }}
              />
              <span>
                <span className="block text-base text-ink">{calc.fields[key].label}</span>
                <span className="mt-0.5 block text-sm leading-snug text-sage">
                  {calc.fields[key].hint}
                </span>
              </span>
            </label>
            {on ? (
              <div className="mt-3 grid gap-3 ps-[2.125rem] sm:grid-cols-[14rem_auto] sm:items-end">
                <MoneyInput
                  id={`guide-${key}`}
                  label={calc.fields[key].label}
                  currency={currency}
                  intl={intl}
                  decimal={draft.decimal}
                  value={draft.amounts[key] ?? ""}
                  onChange={(v) => updateIn("amounts", { [key]: v })}
                />
                {field.portion ? (
                  <div className="flex items-center gap-2 text-sm text-sage">
                    <label htmlFor={`guide-${key}-portion`}>{calc.countedShare}</label>
                    <div className="relative w-20">
                      <input
                        id={`guide-${key}-portion`}
                        type="text"
                        inputMode="decimal"
                        className="field min-h-0 py-1 pe-6 text-sm nums"
                        placeholder={DEFAULT_PORTION_PERCENT[field.portion]}
                        value={draft.portions[field.portion] ?? ""}
                        onChange={(e) =>
                          updateIn("portions", { [field.portion!]: e.target.value })
                        }
                      />
                      <span className="pointer-events-none absolute inset-y-0 end-2 flex items-center">
                        %
                      </span>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * One of the answer's numbered things to do: its number hanging quietly in
 * Newsreader, a hairline above, no box and no disc.
 */
function ToDo({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <li className="border-t border-mist pb-8 pt-6">
      <div className="flex items-baseline gap-3.5">
        <span className="w-5 shrink-0 font-serif text-[1.75rem] leading-none text-brassDeep nums" aria-hidden>
          {n}
        </span>
        <h3 className="font-serif text-h2 text-ink">{title}</h3>
      </div>
      <div className="mt-4 space-y-4 sm:ps-[2.125rem]">{children}</div>
    </li>
  );
}

const RAMADAN_DAY: ZakatDay = { month: 9, day: 1 };
const sameDay = (a: ZakatDay, b: ZakatDay) => a.month === b.month && a.day === b.day;

/**
 * The answer, as a screen of its own: the zakat in gold on the night panel,
 * what counts against the nisab, then what to do, numbered: give it,
 * remember next year, keep it on this phone. The zakat day chosen here is the one My zakat keeps, so the
 * guide and My zakat end the same way. The sums and the rest come after.
 */
function Result({
  headingRef,
  speech,
  sentence,
  m,
  calc,
  locale,
  draft,
  counted,
  outcome,
  money,
  onChange,
  onGiven,
  onStandard,
  onJewellery,
  ratesMissing,
  also,
  inEnglish,
  share,
  easy,
  phone,
  neighbours,
  guessed,
}: {
  /** The heading focus moves to when the answer appears. */
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  speech: Speech;
  /** The answer as one sentence, read out by Listen. */
  sentence: string;
  m: GuideMessages;
  calc: CalcMessages;
  locale: Locale;
  draft: CalcDraft;
  counted: number;
  outcome: ReturnType<typeof computeDraft>;
  money: (n: number) => string;
  onChange: () => void;
  onGiven: (giving: Giving) => void;
  onStandard: (standard: "silver" | "gold") => void;
  /** Count gold jewellery worn (the Hanafi view), or not. */
  onJewellery: (counted: boolean) => void;
  /** Money in another currency is left out, for want of its rate. */
  ratesMissing: boolean;
  /** What else they said they have, which other pages answer. */
  also: Set<Also>;
  /** After a link to a page in English only: "" in English. */
  inEnglish: string;
  share: ShareLabels;
  easy: EasyLabels;
  /** "Put Mizan on your phone", offered with the answer. */
  phone: PhoneLabels;
  neighbours: boolean;
  /** What they marked as a guess, by name. */
  guessed: string[];
}) {
  const signedIn = useSignedIn();
  const myRaw = useStoredValue(MY_KEY);
  // Gold jewellery worn that they entered, and the answer were it counted.
  const worn = outcome.lines.find((l) => l.key === "jewellery" && l.amount > 0) ?? null;
  const ifCounted = useMemo(
    () => (worn && !draft.jewelleryCounted ? computeDraft({ ...draft, jewelleryCounted: true }).result : null),
    [worn, draft],
  );
  const intl = LOCALE_INFO[locale].intl;
  const { result } = outcome;
  const rate = formatPercent(result.rate, draft.basis === "solar" ? 3 : 1, intl);
  const weights = nisabGrams(draft.currency);
  const silverNisab = weights.silver * parseAmount(draft.silverPrice, draft.decimal);
  const goldNisab = weights.gold * parseAmount(draft.goldPrice, draft.decimal);
  // The guide and My zakat keep one zakat day: the one already chosen, or
  // today until another is picked.
  const now = new Date();
  const zakatDay = parseMy(myRaw).zakatDay;
  const todayDay = zakatDayOf(now);
  const nextYear = comingZakatDay(zakatDay ?? todayDay, now);
  const nextYearText = nextYear.toLocaleDateString(intl, { dateStyle: "long", timeZone: "UTC" });
  // Islamic dates in the page's language ("27 Jumada II" in English).
  const hijri = (d: Date) => {
    try {
      return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : intl, {
        calendar: "islamic-umalqura",
        day: "numeric",
        month: "long",
        timeZone: "UTC",
      }).format(d);
    } catch {
      return "";
    }
  };
  const todayUtc = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const days: { zd: ZakatDay; label: string; detail: string }[] = [
    { zd: todayDay, label: m.result.dayToday, detail: hijri(todayUtc) },
  ];
  if (!sameDay(todayDay, RAMADAN_DAY)) {
    const ramadan = nextZakatDay(RAMADAN_DAY, now);
    days.push({
      zd: RAMADAN_DAY,
      label: hijri(ramadan),
      detail: ramadan.toLocaleDateString(intl, { dateStyle: "medium", timeZone: "UTC" }),
    });
  }
  // A day chosen before, in My zakat, stays a choice.
  if (zakatDay && !days.some((d) => sameDay(d.zd, zakatDay))) {
    const next = nextZakatDay(zakatDay, now);
    days.unshift({
      zd: zakatDay,
      label: hijri(next),
      detail: next.toLocaleDateString(intl, { dateStyle: "medium", timeZone: "UTC" }),
    });
  }
  const chosen = zakatDay ?? todayDay;
  const alsoNext = ALSO.filter((a) => also.has(a.key));

  function keepDay(zd: ZakatDay) {
    setStoredValue(MY_KEY, JSON.stringify({ ...parseMy(readStoredValue(MY_KEY)), zakatDay: zd }));
  }

  // Asked to be reminded, either way: today becomes the zakat day, unless one is chosen.
  function reminded(via: "phone" | "calendar") {
    if (!zakatDay) keepDay(todayDay);
    track("Reminder", { via });
    countStep("reminder");
  }

  function calendarFile() {
    const ics = hawlCalendar({
      dueDay: nextYear.toISOString().slice(0, 10),
      calendarLabel: "lunar",
      summary: m.result.reminderSummary,
      description: `${m.result.reminderBody} ${new URL(localePath(locale, "/guide"), window.location.origin)}`,
    });
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "zakat-reminder.ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
    // Revoking at once can cancel the download in Safari and Firefox.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // Counting again next year: on the phone where it can, else in the
  // calendar (on Android, through Google Calendar's link), the date under it.
  const onPhone = fmt(phone.reminders.phoneDay, { date: nextYearText });

  const verdict = result.isDue
    ? fmt(m.result.above, {
        nisab: money(result.nisab),
        rate,
        net: money(result.netZakatable),
        zakat: money(result.zakatDue),
      })
    : fmt(m.result.below, { nisab: money(result.nisab) });
  const working = [
    fmt(m.result.total, { total: money(counted) }),
    outcome.debts > 0
      ? fmt(m.result.debts, { debts: money(outcome.debts), net: money(result.netZakatable) })
      : null,
  ].filter((s): s is string => s !== null);
  const spoken = [sentence, ...(result.isDue ? calc.nextSteps : [])].join(". ");
  /** A way on, as a line: its words, then an arrow at the end. */
  const link = "group flex min-h-[48px] items-center justify-between gap-4 text-base font-semibold text-pine";
  const arrow = <IconArrow className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />;

  // Remember next year: the day, then the calendar.
  const remember = (
    <>
      <p className="text-base text-ink">{m.result.dayBody}</p>
      <ZakatDayTiles
        label={m.result.dayTitle}
        days={days.map((d) => ({
          key: `${d.zd.month}-${d.zd.day}`,
          label: d.label,
          detail: d.detail,
          on: sameDay(d.zd, chosen),
          onPick: () => keepDay(d.zd),
        }))}
      />
      <div>
        <ReminderButton
          want={{ zakatDay: chosen }}
          locale={locale}
          labels={phone.reminders}
          calendar={calendarFile}
          google={{
            event: () => ({
              title: m.result.reminderSummary,
              day: nextYear.toISOString().slice(0, 10),
              details: `${m.result.reminderBody} ${new URL(localePath(locale, "/guide"), window.location.origin)}`,
            }),
            icon: <IconYear className="h-5 w-5" />,
          }}
          onText={onPhone}
          hint={{
            phone: onPhone,
            calendar: fmt(zakatDay ? m.result.reminderHintDay : m.result.reminderHint, { date: nextYearText }),
          }}
          onRemind={reminded}
          className="btn-ghost w-full gap-3 text-base sm:w-auto sm:px-6"
        >
          <IconYear className="h-5 w-5" />
          {m.result.reminder}
        </ReminderButton>
      </div>
    </>
  );

  // Keep it: on this phone, and in the account for those signed in.
  const keep = (
    <>
      <p className="text-base text-ink">{m.result.keepBody}</p>
      <div className="divide-y divide-mist border-y border-mist">
        <PhoneLink href={localePath(locale, "/phone")} label={phone.label} body={phone.body} />
        {signedIn ? null : (
          <Link href={localePath(locale, "/my")} className={link + " py-2"}>
            <span>{phone.my}</span>
            {arrow}
          </Link>
        )}
      </div>
      {signedIn ? (
        <div>
          <Link href="/assets#from-phone" className="btn-ghost w-full sm:w-auto sm:px-6">
            {calc.keepMineCta}
          </Link>
          <p className="mt-2 text-sm text-sage">{calc.keepMineBody}</p>
        </div>
      ) : null}
    </>
  );

  return (
    <div>
      {/* The answer as Home shows it: the zakat in gold on the night panel. */}
      <div className="hero pb-5 md:pb-6">
        <h2 id="guide-step" ref={headingRef} tabIndex={-1} className="outline-none">
          {result.isDue ? (
            <>
              <span className="block text-label font-semibold text-nightSage">{m.result.yours}</span>{" "}
              <span className="mt-2 block animate-fade-up text-gold">
                <BigFigure amount={result.zakatDue} currency={draft.currency} locale={intl} />
              </span>
            </>
          ) : (
            <span className="block py-1 font-serif text-display-md font-medium leading-tight text-nightInk md:text-display-lg">
              {m.result.none}
            </span>
          )}
        </h2>
        {result.isDue ? (
          <p className="mt-3 text-base text-nightSage nums">{fmt(m.result.of, { rate, net: money(result.netZakatable) })}</p>
        ) : null}
        {/* Listen, where the device has a voice for the language. */}
        <div className="mt-2 empty:hidden">
          <ReadAloud text={spoken} lang={locale} listen={speech.listen} stop={speech.stop} withLabel />
        </div>
      </div>

      {/* What counts against the nisab: the picture of the sums, described in words. */}
      <NisabLine
        net={result.netZakatable}
        nisab={result.nisab}
        currency={draft.currency}
        intl={intl}
        labels={{
          above: calc.balanceAbove,
          below: calc.balanceBelow,
          counts: calc.netWealth,
          nisab: draft.standard === "gold" ? calc.nisabGold : calc.nisabSilver,
        }}
        description={[...working, verdict].join(" ")}
        className="mt-6"
      />

      {guessed.length ? (
        <p className="mt-6 border-s-2 border-brass ps-4 text-base text-ink">
          {fmt(m.result.guessed, { items: guessed.join(", ") })}
        </p>
      ) : null}
      {ratesMissing ? (
        <p className="mt-6 border-s-2 border-brass ps-4 text-base text-ink">
          {calc.fields.foreign.label}: {calc.foreign.failed}{" "}
          <Link
            href={localePath(locale, "/calculator")}
            className="font-semibold text-pine underline decoration-pine/40 decoration-1 underline-offset-[0.2em] hover:decoration-pine"
          >
            {m.onePage}
          </Link>
        </p>
      ) : null}
      {worn ? (
        // Gold jewellery they entered is never left out unsaid: whether it is
        // counted, what the other view gives, and the choice to change it.
        <div className="mt-6 border-s-2 border-brass ps-4">
          <p className="text-base text-ink nums">
            {draft.jewelleryCounted
              ? fmt(m.result.jewelleryIn, { amount: money(worn.amount) })
              : `${fmt(m.result.jewelleryOut, { amount: money(worn.amount) })} ${
                  ifCounted?.isDue
                    ? fmt(m.result.jewelleryIf, { zakat: money(ifCounted.zakatDue) })
                    : m.result.jewelleryIfNone
                }`}
          </p>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2" role="group" aria-label={m.steps.jewellery.question}>
            {(
              [
                [true, calc.jewelleryYes],
                [false, calc.jewelleryNo],
              ] as const
            ).map(([value, label]) => (
              <button
                key={label}
                type="button"
                aria-pressed={draft.jewelleryCounted === value}
                onClick={() => onJewellery(value)}
                className={"tile min-h-[56px] justify-center px-4 py-3 pe-9 " + (draft.jewelleryCounted === value ? "tile-on" : "")}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      {result.isDue ? null : <p className="mt-6 text-base text-sage">{calc.belowNext}</p>}

      {/* What to do now, numbered. */}
      <ol className="mt-8">
        {result.isDue ? (
          <ToDo n={1} title={m.result.giveTitle}>
            <div className="space-y-1">
              <p className="text-base text-ink">{calc.nextSteps[0]}</p>
              <p className="text-sm text-sage">{calc.nextSteps[1]}</p>
            </div>
            <Link href={localePath(locale, "/who-can-receive")} className="btn-primary w-full gap-3 sm:w-auto sm:px-6">
              <IconHeart className="h-5 w-5" />
              {m.result.who}
            </Link>
            <ul className="divide-y divide-mist border-y border-mist">
              <li>
                <Link href={localePath(locale, "/give")} className={link}>
                  <span>{phone.give}</span>
                  {arrow}
                </Link>
              </li>
              {/* Needs near you are in English only so far. */}
              {neighbours ? (
                <li>
                  <Link href="/neighbours?zakat=1" className={link}>
                    <span>Give it to a family near you</span>
                    {arrow}
                  </Link>
                </li>
              ) : null}
            </ul>
            <GivenThisYear
              id="guide-given"
              draft={draft}
              due={result.zakatDue}
              money={money}
              onChange={onGiven}
              m={calc}
              intl={intl}
              className=""
            />
          </ToDo>
        ) : null}
        <ToDo n={result.isDue ? 2 : 1} title={m.result.dayTitle}>
          {remember}
        </ToDo>
        <ToDo n={result.isDue ? 3 : 2} title={m.result.keepTitle}>
          {keep}
        </ToDo>
      </ol>

      {alsoNext.length ? (
        <section aria-labelledby="guide-also" className="mb-8">
          <h3 id="guide-also" className="font-serif text-h2 text-ink">
            {m.result.alsoTitle}
          </h3>
          <ul className="mt-3 divide-y divide-mist border-y border-mist">
            {alsoNext.map((a) => {
              const translated = isLocalizedPath(a.href);
              return (
                <li key={a.key}>
                  <Link href={translated ? localePath(locale, a.href) : a.href} className={link + " py-2"}>
                    <span className="flex items-center gap-3">
                      <a.Icon className="h-6 w-6 shrink-0 text-sage" />
                      <span>
                        {m.result.also[a.key]}
                        {translated ? "" : inEnglish}
                      </span>
                    </span>
                    {arrow}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {/* Folded: the sums, and the nisab to use. */}
      <details className="group border-y border-mist">
        <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold text-pine [&::-webkit-details-marker]:hidden">
          <span className="min-w-0">{m.howWorked}</span>
          <IconChevron className="h-5 w-5 shrink-0 transition-transform duration-200 group-open:rotate-180" />
        </summary>
        <div className="mb-6 mt-1 space-y-5">
          <div className="space-y-2 text-base text-ink">
            {working.map((s) => (
              <p key={s}>{s}</p>
            ))}
            <p>{verdict}</p>
            <p className="text-sm text-sage">{m.result.hawl}</p>
          </div>
          {outcome.lines.length > 0 ? (
            <dl className="divide-y divide-mist border-y border-mist">
              {outcome.lines.map((line, i) => (
                <div key={`${line.account ?? line.key}-${i}`} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2.5">
                  <dt className="min-w-0 grow basis-[8rem] text-base text-ink">
                    {line.account ? calc.accounts.kinds[line.account].label : calc.fields[line.key].label}
                    {line.currency ? ` (${line.currency})` : ""}
                    {line.zakatablePortion === 0 && line.key === "jewellery" ? (
                      <span className="block text-sm text-sage">{calc.jewelleryNo}</span>
                    ) : line.zakatablePortion < 1 ? (
                      <span className="block text-sm text-sage nums">
                        {fmt(calc.shareOf, {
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
              {outcome.debts > 0 ? (
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2.5">
                  <dt className="min-w-0 grow basis-[8rem] text-base text-ink">{calc.debtsDueNow}</dt>
                  <dd className="ms-auto shrink-0 font-serif text-lg text-danger nums">−{money(outcome.debts)}</dd>
                </div>
              ) : null}
            </dl>
          ) : null}
          <fieldset>
            <legend className="text-base font-semibold text-ink">{m.steps.nisab.title}</legend>
            <p className="mt-1 text-sm text-sage">{m.steps.nisab.body}</p>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              <Choice
                name="guide-result-standard"
                checked={draft.standard === "silver"}
                onChange={() => onStandard("silver")}
                title={fmt(calc.silverTitle, { grams: gramsText(weights.silver, intl) })}
                detail={
                  silverNisab > 0
                    ? fmt(calc.silverDetailWithValue, { amount: money(silverNisab) })
                    : calc.silverDetail
                }
              />
              <Choice
                name="guide-result-standard"
                checked={draft.standard === "gold"}
                onChange={() => onStandard("gold")}
                title={fmt(calc.goldTitle, { grams: gramsText(weights.gold, intl) })}
                detail={goldNisab > 0 ? money(goldNisab) : calc.goldDetail}
              />
            </div>
          </fieldset>
          {/* The calculator: every question on one page, for anyone who wants it. */}
          <Link href={localePath(locale, "/calculator")} className={link + " border-t border-mist pt-2"}>
            <span>{m.onePage}</span>
            {arrow}
          </Link>
        </div>
      </details>

      <div className="mt-3 flex flex-wrap items-center gap-x-8">
        <button
          type="button"
          className="inline-flex min-h-[44px] items-center text-label font-semibold text-pine underline decoration-pine/40 decoration-1 underline-offset-[0.25em] hover:decoration-pine"
          onClick={onChange}
        >
          {m.result.change}
        </button>
        <button
          type="button"
          className="inline-flex min-h-[44px] items-center text-label font-semibold text-pine underline decoration-pine/40 decoration-1 underline-offset-[0.25em] hover:decoration-pine"
          onClick={() => window.print()}
        >
          {m.result.print}
        </button>
      </div>

      <div className="mt-4 border-t border-mist pt-4">
        <ShareButton
          label={m.result.share}
          text={m.result.shareText}
          path={localePath(locale, "/guide")}
          labels={share}
        />
      </div>

      <div className="mt-6">
        <EasyCheck page="guide" locale={locale} m={easy} />
      </div>
    </div>
  );
}
