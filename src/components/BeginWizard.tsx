"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { SpeakButton, SpeakStatus, useSpokenAmount } from "@/components/SpeakAmount";
import type { Settings } from "@/db/schema";
import { categoryForMadhhab, parseMadhhab, type Madhhab } from "@/lib/madhhab";
import { formatMoney } from "@/lib/money";
import { metalsLookLikeDefaults } from "@/lib/giving-window";
import { CurrencySelect } from "@/components/public/VisitorCurrency";
import { sendJson } from "@/lib/client-fetch";
import { countStep } from "@/lib/analytics";
import { readStoredValue, setStoredValue, useHydrated } from "@/lib/client-store";
import { readableDay } from "@/lib/dates";
import { fmt, localePath } from "@/i18n/config";
import { categoryWords } from "@/i18n/app/formats";
import { plural, useAppText, withParts } from "@/components/AppText";
import { HaveElsewhere, HaveTiles } from "@/components/HaveTiles";
import ZakatDayTiles from "@/components/ZakatDayTiles";
import { haveKind, isGuideAlso, type HaveKind, type HaveText } from "@/lib/have-kinds";
import type { CategoryKey } from "@/lib/categories";
import {
  CALC_STORAGE_KEY,
  VISITOR_CURRENCY_KEY,
  currencyForLocale,
  decimalMarkFor,
  draftIsEmpty,
  draftToLedger,
  parseDraft,
  type CalcDraft,
  type LedgerCarryOver,
  type LedgerLabels,
} from "@/lib/calculator";
import { GUIDE_KEY } from "@/lib/guide-state";
import {
  MY_KEY,
  comingZakatDay,
  lastZakatDay,
  nextZakatDay,
  parseMy,
  paymentsTotal,
  zakatDayOf,
  type ZakatDay,
} from "@/lib/my-zakat";

// Two steps: the zakat day (with the money and today's prices filled in,
// changeable on the same screen), then what you have.
const STEP_COUNT = 2;
const STEP_KEY = "mizan-begin-step";

/** What this visitor entered in the public calculator, if anything, as lines named in the account's words. */
function calculatorDraft(labels: LedgerLabels): { draft: CalcDraft; ledger: LedgerCarryOver } | null {
  const stored = parseDraft(readStoredValue(CALC_STORAGE_KEY));
  if (!stored) return null;
  const draft = stored.decimal ? stored : { ...stored, decimal: decimalMarkFor(navigator.language) };
  return draftIsEmpty(draft) ? null : { draft, ledger: draftToLedger(draft, labels) };
}

/** The step to resume at, if setup was left part-way. */
function resumeStep(): number {
  const n = parseInt(readStoredValue(STEP_KEY) ?? "", 10);
  return n >= 0 && n < STEP_COUNT ? n : 0;
}

/**
 * The zakat day's words, from the guide's answer and My zakat, so setup asks
 * it the way they do.
 */
export interface DayWords {
  title: string;
  body: string;
  /** "Today". */
  today: string;
  /** "next on {date}". */
  nextOn: string;
  /** "Or another day". */
  other: string;
}

const RAMADAN_DAY: ZakatDay = { month: 9, day: 1 };
const isoDay = (d: Date) => d.toISOString().slice(0, 10);

interface WizardProps {
  name: string;
  settings: Settings;
  /** The calculator's lines in the account's language. */
  labels: LedgerLabels;
  /** "What do you have?" in the guide's words. */
  have: HaveText;
  day: DayWords;
}

export default function BeginWizard(props: WizardProps) {
  // The saved step lives in this browser, so mount once hydrated with it as
  // the initial state.
  const hydrated = useHydrated();
  if (!hydrated) return null;
  return <Wizard {...props} />;
}

function Wizard({ name, settings, labels, have, day }: WizardProps) {
  const router = useRouter();
  const { t, locale, intl, dates } = useAppText();
  const money = (n: number, code: string) => formatMoney(n, code, intl);
  const [step, setStep] = useState(resumeStep);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The message sits above the step, so on a short phone it can be out of
  // view of the button that caused it: bring it into view each time.
  const errorRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (!error) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    errorRef.current?.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
  }, [error]);

  // Starter placeholders are not real prices, so the fields start empty, or
  // with what the visitor already used in the public calculator.
  const starter = metalsLookLikeDefaults(settings.goldPricePerGram, settings.silverPricePerGram);
  const [carry] = useState(() => calculatorDraft(labels));
  const fromCalc = starter ? carry?.draft : undefined;
  // A new account starts in the visitor's own money: what they chose on the
  // public pages, or their browser's region, never a fixed default.
  const [currency, setCurrency] = useState(
    fromCalc?.currency ||
      (starter ? readStoredValue(VISITOR_CURRENCY_KEY) || currencyForLocale(navigator.language) : settings.currency) ||
      "USD",
  );
  // How zakat is counted keeps what most people use, or what the calculator
  // used; Settings can change it later.
  const nisabStandard = fromCalc?.standard ?? settings.nisabStandard;
  const calendarBasis = fromCalc?.basis ?? settings.calendarBasis;
  const madhhab: Madhhab = parseMadhhab(settings.madhhab);
  const [gold, setGold] = useState(
    starter ? (carry?.ledger.prices.goldPricePerGram ?? 0) : settings.goldPricePerGram,
  );
  const [silver, setSilver] = useState(
    starter ? (carry?.ledger.prices.silverPricePerGram ?? 0) : settings.silverPricePerGram,
  );
  // What the visitor kept in My zakat: their zakat day starts the hawl, and
  // what they noted giving comes along as zakat records. Without one, the
  // year is taken to start on the last 1 Ramadan, the day most people keep.
  const [mine] = useState(() => parseMy(readStoredValue(MY_KEY)));
  const zakatDay = mine.zakatDay ?? RAMADAN_DAY;
  const zakatDayStart = isoDay(lastZakatDay(zakatDay, new Date()));
  const [hawlStartDate, setHawlStartDate] = useState(settings.hawlStartDate ?? zakatDayStart);
  // The zakat day as the guide's answer and My zakat offer it: today, or
  // 1 Ramadan, and a day kept in My zakat. Each starts the year on its last
  // coming; any other day is typed under "Or another day".
  const [now] = useState(() => new Date());
  const todayDay = zakatDayOf(now);
  const dayTiles: { zd: ZakatDay; label: string; detail: string }[] = [
    { zd: todayDay, label: day.today, detail: `${todayDay.day} ${t.hijriMonths[todayDay.month - 1]}` },
  ];
  for (const zd of mine.zakatDay ? [RAMADAN_DAY, mine.zakatDay] : [RAMADAN_DAY]) {
    if (dayTiles.some((d) => d.zd.month === zd.month && d.zd.day === zd.day)) continue;
    dayTiles.push({
      zd,
      label: `${zd.day} ${t.hijriMonths[zd.month - 1]}`,
      detail: fmt(day.nextOn, { date: readableDay(isoDay(nextZakatDay(zd, now)), dates) }),
    });
  }
  const tileStarts = dayTiles.map((d) => isoDay(lastZakatDay(d.zd, now)));
  // Another day, typed: open from the start when the one saved is none of the tiles.
  const [otherDay, setOtherDay] = useState(() => Boolean(hawlStartDate) && !tileStarts.includes(hawlStartDate));
  const [pickCurrency, setPickCurrency] = useState(false);
  const [editPrices, setEditPrices] = useState(false);
  const [lookup, setLookup] = useState<"idle" | "loading" | "failed">("idle");
  const pricesKnown = gold > 0 && silver > 0 && !metalsLookLikeDefaults(gold, silver);

  function go(n: number) {
    setStep(n);
    setStoredValue(STEP_KEY, String(n));
  }

  const [assetLabel, setAssetLabel] = useState("");
  const [assetAmount, setAssetAmount] = useState("");
  // Say the amount instead of typing it, where the browser can listen. Amounts are typed with a dot here.
  const voice = useSpokenAmount(".", setAssetAmount);
  // The first holding, picked from the same tiles as the guide's. Money in
  // the bank is what most people have, so it starts picked.
  const [kind, setKind] = useState<HaveKind>("bank");
  // Under "Something else", the rarer kind it is.
  const [rare, setRare] = useState<CategoryKey>(haveKind("more").categories[0]);
  const kindMeta = haveKind(kind);
  // What the account adds it as; none for kinds counted on their own page.
  const assetCategory: CategoryKey | null = kind === "more" ? rare : (kindMeta.categories[0] ?? null);
  // A name to stand in when none is typed: the tile's, or the rarer kind's.
  const kindName = kind === "more" ? categoryWords(t, rare).label : have.names[kind];
  // Set once the first holding is saved, so retrying a failed finish does
  // not add it twice. The calculator's holdings and debts are tracked apart
  // for the same reason: a retry sends only what has not landed yet.
  const [assetSaved, setAssetSaved] = useState(false);
  // With the calculator's figures on offer, adding something by hand waits to be asked for.
  const [addOwn, setAddOwn] = useState(false);
  const [carriedAssets, setCarriedAssets] = useState(false);
  const [carriedDebts, setCarriedDebts] = useState(0);
  const [carriedPayments, setCarriedPayments] = useState(0);

  async function saveSettings(patch: Record<string, unknown>) {
    const body = {
      currency,
      nisabStandard,
      calendarBasis,
      // Until prices are entered, resend the stored ones (the API needs both).
      goldPricePerGram: gold || settings.goldPricePerGram,
      silverPricePerGram: silver || settings.silverPricePerGram,
      hawlStartDate: hawlStartDate || null,
      madhhab,
      trustedAckAt: settings.trustedAckAt,
      setupComplete: false,
      ...patch,
    };
    const res = await sendJson("/api/settings", "PUT", body, t.common.couldNotSave);
    if (!res.ok) throw new Error(res.error);
  }

  /** Today's prices for `code`, filled in without a question. */
  async function lookUpPrices(code: string) {
    setLookup("loading");
    const res = await fetch(`/api/metals?currency=${encodeURIComponent(code)}`).catch(() => null);
    const data = (await res?.json().catch(() => ({}))) ?? {};
    if (!res?.ok || !(data.goldPricePerGram > 0) || !(data.silverPricePerGram > 0)) {
      setLookup("failed");
      return;
    }
    setGold(data.goldPricePerGram);
    setSilver(data.silverPricePerGram);
    setLookup("idle");
  }

  // Nobody knows the price of a gram of gold: look it up as setup opens.
  useEffect(() => {
    if (!pricesKnown) void Promise.resolve(currency).then(lookUpPrices);
    // Only on opening; a change of money looks them up again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function changeCurrency(code: string) {
    setCurrency(code);
    setPickCurrency(false);
    setGold(0);
    setSilver(0);
    void lookUpPrices(code);
  }

  /** Step one done: money, prices and the zakat day saved together. */
  async function nextFromYear(date: string) {
    if (!pricesKnown) {
      setEditPrices(true);
      setError(t.begin.needPrices);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await saveSettings({ hawlStartDate: date || null, trustedAckAt: settings.trustedAckAt ?? new Date().toISOString() });
      go(1);
    } catch (e) {
      setError(e instanceof Error ? e.message : t.common.couldNotSave);
    }
    setBusy(false);
  }

  async function finish(withAsset: boolean | "calculator") {
    setBusy(true);
    setError(null);
    try {
      if (withAsset === "calculator" && carry && !assetSaved) {
        // Prices are saved first, so weighed metal is valued at the same rate.
        await saveSettings({});
        if (carry.ledger.assets.length > 0 && !carriedAssets) {
          const res = await sendJson(
            "/api/assets/import",
            "POST",
            { rows: carry.ledger.assets },
            t.begin.couldNotBringHoldings,
          );
          if (!res.ok) throw new Error(res.error);
          setCarriedAssets(true);
        }
        for (const [i, debt] of carry.ledger.liabilities.entries()) {
          if (i < carriedDebts) continue;
          const res = await sendJson("/api/liabilities", "POST", debt, t.begin.couldNotAddDebts);
          if (!res.ok) throw new Error(res.error);
          setCarriedDebts(i + 1);
        }
        for (const [i, p] of mine.payments.entries()) {
          if (i < carriedPayments) continue;
          const res = await sendJson(
            "/api/giving",
            "POST",
            { amount: p.amount, type: "zakat", recipient: p.to || null, date: p.day },
            t.begin.couldNotBringGiven,
          );
          if (!res.ok) throw new Error(res.error);
          setCarriedPayments(i + 1);
        }
        // They live in the ledger now; the zakat day and the record stay on the phone.
        if (mine.payments.length) {
          setStoredValue(MY_KEY, JSON.stringify({ ...parseMy(readStoredValue(MY_KEY)), payments: [] }));
        }
        setAssetSaved(true);
        setStoredValue(CALC_STORAGE_KEY, null);
        setStoredValue(GUIDE_KEY, null);
      } else if (withAsset === true && !assetSaved && assetCategory) {
        const amount = parseFloat(assetAmount);
        if (!(amount >= 0)) {
          setError(t.begin.enterHowMuch);
          document.getElementById("aamount")?.focus({ preventScroll: true });
          setBusy(false);
          return;
        }
        // A name is optional: the kind they tapped stands in for it.
        const label = assetLabel.trim() || kindName;
        const portion = categoryForMadhhab(assetCategory, madhhab).defaultZakatablePortion;
        const res = await sendJson(
          "/api/assets",
          "POST",
          {
            category: assetCategory,
            label,
            amount,
            zakatablePortion: portion,
          },
          t.begin.couldNotAdd,
        );
        if (!res.ok) throw new Error(res.error);
        setAssetSaved(true);
      }
      await saveSettings({
        hawlStartDate: hawlStartDate || null,
        setupComplete: true,
      });
      setStoredValue(STEP_KEY, null);
      countStep("setup");
      router.push("/dashboard?welcome=1");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : t.begin.couldNotFinish);
      setBusy(false);
    }
  }

  const showPriceFields = editPrices || lookup === "failed" || (lookup === "idle" && !pricesKnown);

  const offerCarry = Boolean(carry && !assetSaved && !addOwn);

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-serif text-3xl text-ink">{fmt(t.begin.title, { name })}</h1>
        <p className="mt-2 text-base text-sage">{t.begin.later}</p>
      </header>

      <ol className="flex gap-2" aria-label={t.begin.stepsLabel}>
        {t.begin.steps.map((label, i) => (
          <li
            key={label}
            aria-current={i === step ? "step" : undefined}
            className={"h-2 flex-1 rounded-full " + (i <= step ? "bg-pine" : "bg-mist")}
          >
            <span className="sr-only">
              {i + 1}. {label}
            </span>
          </li>
        ))}
      </ol>

      {error && (
        <p ref={errorRef} className="text-base text-danger" role="alert">
          {error}
        </p>
      )}

      {step === 0 && (
        <section className="space-y-6">
          <div className="space-y-2 text-base text-sage">
            <p>
              {withParts(t.begin.amountsIn, { currency: <span className="font-medium text-ink">{currency}</span> })} ·{" "}
              <button
                id="change-currency"
                type="button"
                className="inline-flex min-h-[44px] items-center text-pine underline underline-offset-2"
                aria-expanded={pickCurrency}
                onClick={() => setPickCurrency((p) => !p)}
              >
                {t.common.change}
              </button>
            </p>
            {pickCurrency ? (
              <div className="max-w-xs">
                <CurrencySelect
                  value={currency}
                  onChange={changeCurrency}
                  id="currency"
                  label={t.begin.currencyLabel}
                  locale={locale}
                />
              </div>
            ) : null}
            {lookup === "loading" ? (
              <p role="status">{t.begin.gettingPrices}</p>
            ) : pricesKnown && !editPrices ? (
              <p>
                {fmt(t.begin.todaysPrices, { gold: money(gold, currency), silver: money(silver, currency) })} ·{" "}
                <button
                  id="change-prices"
                  type="button"
                  className="inline-flex min-h-[44px] items-center text-pine underline underline-offset-2"
                  onClick={() => setEditPrices(true)}
                >
                  {t.common.change}
                </button>
              </p>
            ) : null}
            {showPriceFields ? (
              <div className="space-y-3">
                {lookup === "failed" ? (
                  <p>{t.begin.pricesFailed}</p>
                ) : null}
                <div className="grid max-w-md gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label mb-1.5" htmlFor="gold">
                      {fmt(t.begin.goldGram, { currency })}
                    </label>
                    <input
                      id="gold"
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      min="0"
                      className="field nums"
                      value={gold || ""}
                      onChange={(e) => setGold(parseFloat(e.target.value) || 0)}
                    />
                  </div>
                  <div>
                    <label className="label mb-1.5" htmlFor="silver">
                      {fmt(t.begin.silverGram, { currency })}
                    </label>
                    <input
                      id="silver"
                      type="number"
                      inputMode="decimal"
                      step="0.0001"
                      min="0"
                      className="field nums"
                      value={silver || ""}
                      onChange={(e) => setSilver(parseFloat(e.target.value) || 0)}
                    />
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          {/* The zakat day, asked as the guide's answer and My zakat ask it. */}
          <div className="space-y-3">
            <h2 className="font-serif text-2xl text-ink">{day.title}</h2>
            <p className="text-base text-sage">{day.body}</p>
            <ZakatDayTiles
              label={day.title}
              days={dayTiles.map((d, i) => ({
                key: `${d.zd.month}-${d.zd.day}`,
                label: d.label,
                detail: d.detail,
                on: !otherDay && hawlStartDate === tileStarts[i],
                onPick: () => {
                  setHawlStartDate(tileStarts[i]);
                  setOtherDay(false);
                },
              }))}
            />
            <details
              className="group border-t border-mist pt-1"
              open={otherDay}
              onToggle={(e) => setOtherDay(e.currentTarget.open)}
            >
              <summary
                id="hawl-other"
                className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-3 text-base font-medium text-pine [&::-webkit-details-marker]:hidden"
              >
                {day.other}
                <span className="text-xl text-sage transition group-open:rotate-45" aria-hidden>
                  +
                </span>
              </summary>
              <div className="mt-2 max-w-xs">
                <label className="label mb-1.5" htmlFor="hawl">
                  {t.begin.dayStarted}
                </label>
                <input
                  id="hawl"
                  type="date"
                  className="field"
                  value={hawlStartDate}
                  onChange={(e) => setHawlStartDate(e.target.value)}
                />
              </div>
            </details>
            <p className="text-sm text-sage">
              {mine.zakatDay
                ? fmt(t.begin.fromMy, { date: `${mine.zakatDay.day} ${t.hijriMonths[mine.zakatDay.month - 1]}` })
                : t.begin.mostPeople}{" "}
              {hawlStartDate ? fmt(t.begin.dueAround, { date: readableDay(nextYear(hawlStartDate), dates) }) : null}
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
            <button
              type="button"
              className="btn-primary w-full py-3 text-base sm:order-2 sm:w-auto"
              disabled={busy || lookup === "loading"}
              onClick={() => void nextFromYear(hawlStartDate)}
            >
              {t.common.continue}
            </button>
            <button
              type="button"
              className="min-h-[44px] text-base text-pine underline-offset-2 hover:underline sm:order-1"
              disabled={busy || lookup === "loading"}
              onClick={() => {
                setHawlStartDate("");
                void nextFromYear("");
              }}
            >
              {t.begin.setLater}
            </button>
          </div>
        </section>
      )}

      {step === 1 && (
        <section className="space-y-5">
          <h2 className="font-serif text-2xl text-ink">{t.begin.haveTitle}</h2>
          {offerCarry && carry ? (
            <div className="border border-pine/40 bg-pine/5 px-4 py-4">
              <p className="text-base font-medium text-ink">{t.begin.fromCalculator}</p>
              <ul className="mt-2 space-y-1 text-sm">
                {carry.ledger.assets.map((a) => (
                  <li key={a.label} className="flex justify-between gap-3">
                    <span className="text-sage">{a.label}</span>
                    <span className="text-ink nums">{money(a.amount, carry.ledger.currency)}</span>
                  </li>
                ))}
                {carry.ledger.liabilities.map((l) => (
                  <li key={l.label} className="flex justify-between gap-3">
                    <span className="text-sage">{l.label}</span>
                    <span className="text-danger nums">−{money(l.amount, carry.ledger.currency)}</span>
                  </li>
                ))}
                {mine.payments.length ? (
                  <li className="flex justify-between gap-3 border-t border-pine/20 pt-1">
                    <span className="text-sage">{plural(t.begin.given, mine.payments.length, intl)}</span>
                    <span className="text-pine nums">{money(paymentsTotal(mine.payments), carry.ledger.currency)}</span>
                  </li>
                ) : null}
              </ul>
              {carry.ledger.currency !== currency ? (
                <p className="mt-2 text-sm text-warn">
                  {fmt(t.begin.otherCurrency, { from: carry.ledger.currency, to: currency })}
                </p>
              ) : null}
              <button
                type="button"
                className="btn-primary mt-4 w-full py-3 text-base sm:w-auto"
                disabled={busy}
                onClick={() => finish("calculator")}
              >
                {busy ? t.common.saving : t.begin.bringIn}
              </button>
            </div>
          ) : null}
          {offerCarry ? (
            // One big button: the figures already worked out. Typing something
            // else, skipping, or going back stay small underneath.
            <div className="flex flex-col items-start gap-1">
              <button
                type="button"
                className="inline-flex min-h-[44px] items-center text-base text-pine underline-offset-2 hover:underline"
                onClick={() => setAddOwn(true)}
              >
                {t.begin.addElse}
              </button>
              <button
                type="button"
                className="inline-flex min-h-[44px] items-center text-base text-pine underline-offset-2 hover:underline"
                disabled={busy}
                onClick={() => finish(false)}
              >
                {t.begin.skip}
              </button>
              <button
                type="button"
                className="inline-flex min-h-[44px] items-center text-base text-sage underline-offset-2 hover:underline"
                onClick={() => go(0)}
              >
                {t.common.back}
              </button>
            </div>
          ) : (
            <>
              <p className="text-base text-sage">{t.begin.startWithOne}</p>
              {/* The guide's tiles, in its order. One is picked here, not several. */}
              <HaveTiles names={have.names} label={t.begin.whatItIs} isOn={(k) => k === kind} onPick={setKind} />
              {kind === "more" ? (
                <div className="max-w-sm">
                  <label className="label mb-1.5" htmlFor="akind">
                    {t.assets.whatKind}
                  </label>
                  <select
                    id="akind"
                    className="field"
                    value={rare}
                    onChange={(e) => setRare(e.target.value as CategoryKey)}
                  >
                    {haveKind("more").categories.map((c) => (
                      <option key={c} value={c}>
                        {categoryWords(t, c).label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
              {/* A shop is worked out whole on its own page; crops, animals and the
                  rest are not holdings, so they are only pointed to. */}
              {isGuideAlso(kind) && kindMeta.href ? (
                <HaveElsewhere kind={kind} line={have.pages[kind]} href={localePath(locale, kindMeta.href)} />
              ) : null}
              {assetCategory ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label id="aamount-label" className="label mb-1.5" htmlFor="aamount">
                      {fmt(t.begin.howMuch, { currency })}
                    </label>
                    <div className="relative">
                      <input
                        id="aamount"
                        type="number"
                        inputMode="decimal"
                        step="0.01"
                        min="0"
                        className={"field nums" + (voice.supported ? " pe-12" : "")}
                        value={assetAmount}
                        onChange={(e) => setAssetAmount(e.target.value)}
                        placeholder="0"
                        aria-describedby={voice.message ? "aamount-heard" : undefined}
                      />
                      <SpeakButton voice={voice} labelId="aamount-label" />
                    </div>
                    <SpeakStatus voice={voice} id="aamount-heard" />
                  </div>
                  <div>
                    <label className="label mb-1.5" htmlFor="alabel">
                      {t.begin.nameIt}
                    </label>
                    <input
                      id="alabel"
                      className="field"
                      value={assetLabel}
                      onChange={(e) => setAssetLabel(e.target.value)}
                      placeholder={kindName}
                    />
                  </div>
                </div>
              ) : null}
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                {assetCategory ? (
                  <button
                    type="button"
                    className="btn-primary w-full py-3 text-base sm:order-2 sm:w-auto"
                    disabled={busy}
                    onClick={() => finish(true)}
                  >
                    {busy ? t.common.saving : t.begin.addFinish}
                  </button>
                ) : null}
                <button
                  type="button"
                  className="btn-ghost sm:order-1"
                  disabled={busy}
                  onClick={() => finish(false)}
                >
                  {t.begin.skip}
                </button>
                <button
                  type="button"
                  className="min-h-[44px] text-base text-pine underline-offset-2 hover:underline sm:order-3"
                  onClick={() => (carry && !assetSaved ? setAddOwn(false) : go(0))}
                >
                  {t.common.back}
                </button>
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}

/**
 * The same Islamic day a year later, as the tiles' "next on" dates are worked
 * out (an Islamic year is about 354 days).
 */
function nextYear(day: string): string {
  const d = new Date(`${day}T12:00:00Z`);
  return isoDay(comingZakatDay(zakatDayOf(d), d));
}
