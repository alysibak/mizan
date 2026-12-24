"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import NumberBox from "@/components/NumberBox";
import type { Settings } from "@/db/schema";
import { categoryForMadhhab, parseMadhhab, type Madhhab } from "@/lib/madhhab";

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
import AmountField from "@/components/AmountField";
import { IconYear } from "@/components/icons";
import { QUIET_LINK } from "@/components/quiet-link";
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
  MY_CALENDAR,
  MY_KEY,
  comingZakatDay,
  lastZakatDay,
  nextZakatDay,
  parseMy,
  paymentsTotal,
  zakatDayOf,
  type ZakatDay,
} from "@/lib/my-zakat";
import { plainMoney } from "@/components/plain-money";

// One question a screen: the zakat day (with the money and today's prices
// filled in, changeable on the same screen), what you have, and how much.
// Only the first two are kept to resume at: how much is asked again from the
// tiles, where what it was is chosen.
const SAVED_STEPS = 2;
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
  return n >= 0 && n < SAVED_STEPS ? n : 0;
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
  const money = (n: number, code: string) => plainMoney(n, code, intl);
  const [step, setStep] = useState(resumeStep);
  const [busy, setBusy] = useState(false);
  // Said in the bar, just above the button that caused it, so it is in view
  // however long the screen.
  const [error, setError] = useState<string | null>(null);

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
  // As typed; blank while nobody has said.
  const [goldPrice, setGoldPrice] = useState(() =>
    String((starter ? carry?.ledger.prices.goldPricePerGram : settings.goldPricePerGram) || ""),
  );
  const [silverPrice, setSilverPrice] = useState(() =>
    String((starter ? carry?.ledger.prices.silverPricePerGram : settings.silverPricePerGram) || ""),
  );
  const gold = Number(goldPrice) || 0;
  const silver = Number(silverPrice) || 0;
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
  // One lunar year on from the day the year began: the next zakat day for
  // every tile, and for a day typed long ago, a zakat day already come.
  const dueDay = hawlStartDate ? nextYear(hawlStartDate) : null;
  const [otherDay, setOtherDay] = useState(() => Boolean(hawlStartDate) && !tileStarts.includes(hawlStartDate));
  const [pickCurrency, setPickCurrency] = useState(false);
  const [editPrices, setEditPrices] = useState(false);
  const [lookup, setLookup] = useState<"idle" | "loading" | "failed">("idle");
  const pricesKnown = gold > 0 && silver > 0 && !metalsLookLikeDefaults(gold, silver);

  function go(n: number) {
    setError(null);
    setStep(n);
    setStoredValue(STEP_KEY, String(Math.min(n, SAVED_STEPS - 1)));
  }

  const [assetLabel, setAssetLabel] = useState("");
  const [assetAmount, setAssetAmount] = useState("");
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

  // Each new screen is announced by moving focus to its question, and starts
  // at its top.
  const heading = useRef<HTMLHeadingElement>(null);
  const screen = step === 1 && carry && !assetSaved && !addOwn ? "figures" : String(step);
  const firstScreen = useRef(true);
  useEffect(() => {
    if (firstScreen.current) {
      firstScreen.current = false;
      return;
    }
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [screen]);

  async function saveSettings(patch: Record<string, unknown>) {
    const body = {
      currency,
      nisabStandard,
      calendarBasis,
      // Until prices are entered, resend the stored ones (the API needs both).
      goldPricePerGram: gold || settings.goldPricePerGram,
      silverPricePerGram: silver || settings.silverPricePerGram,
      hawlStartDate: hawlStartDate || null,
      // The calendar the day is picked in here, or it would have another name
      // in the account on about half of all days, and come round a day apart.
      // Someone who set up before keeps the calendar they have.
      hijriCalendar: settings.setupComplete ? settings.hijriCalendar : MY_CALENDAR,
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
    setGoldPrice(String(data.goldPricePerGram));
    setSilverPrice(String(data.silverPricePerGram));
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
    setGoldPrice("");
    setSilverPrice("");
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
  // One question a screen: the zakat day, what you have, and how much. With
  // the calculator's figures on offer, the second screen brings them in.
  const total = step === 1 && offerCarry ? 2 : 3;
  const HoldingIcon = kindMeta.Icon;

  const errorLine = error ? (
    <p className="mb-3 text-base font-semibold text-danger" role="alert">
      {error}
    </p>
  ) : null;

  return (
    <div className="flex flex-1 flex-col">
      <h1 className="text-sm font-semibold text-sage">{fmt(t.begin.title, { name })}</h1>
      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4">
        {/* Where they are, said plainly, over a row of short segments that fills as they go. */}
        <p className="text-label font-semibold text-ink nums">{fmt(t.begin.stepOf, { n: step + 1, total })}</p>
        <p className="text-sm text-sage">
          {withParts(t.begin.amountsIn, { currency: <span className="font-semibold text-ink">{currency}</span> })} ·{" "}
          <button
            id="change-currency"
            type="button"
            className={QUIET_LINK}
            aria-expanded={pickCurrency}
            onClick={() => setPickCurrency((p) => !p)}
          >
            {t.common.change}
          </button>
        </p>
      </div>
      <Segments n={step + 1} total={total} />
      {pickCurrency ? (
        <div className="mt-4 sm:max-w-sm">
          <CurrencySelect value={currency} onChange={changeCurrency} id="currency" label={t.begin.currencyLabel} locale={locale} />
        </div>
      ) : null}

      {step === 0 ? (
        // A form, so the keyboard's own Go key does what Continue does.
        <form
          noValidate
          className="flex flex-1 flex-col"
          onSubmit={(e) => {
            e.preventDefault();
            void nextFromYear(hawlStartDate);
          }}
        >
          {/* The zakat day, asked as the guide's answer and My zakat ask it. */}
          <Question headingRef={heading} Icon={IconYear} title={day.title} body={day.body} />
          <div className="mt-6">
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
          </div>
          <details className="group mt-3" open={otherDay} onToggle={(e) => setOtherDay(e.currentTarget.open)}>
            <summary
              id="hawl-other"
              className="inline-flex min-h-[44px] cursor-pointer list-none items-center gap-1.5 text-label font-semibold text-pine hover:text-ink [&::-webkit-details-marker]:hidden"
            >
              {day.other}
              <Chevron />
            </summary>
            <div className="mt-2 sm:max-w-xs">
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
          <p className="mt-3 max-w-prose text-base text-sage">
            {mine.zakatDay
              ? fmt(t.begin.fromMy, { date: `${mine.zakatDay.day} ${t.hijriMonths[mine.zakatDay.month - 1]}` })
              : t.begin.mostPeople}{" "}
            {dueDay
              ? fmt(dueDay < isoDay(now) ? t.begin.dayCame : t.begin.nextDay, { date: readableDay(dueDay, dates) })
              : null}
          </p>
          <div className="mt-4">
            <button
              type="button"
              className={"text-label " + QUIET_LINK}
              disabled={busy || lookup === "loading"}
              onClick={() => {
                setHawlStartDate("");
                void nextFromYear("");
              }}
            >
              {t.begin.setLater}
            </button>
          </div>

          {/* Today's prices set the minimum. They are looked up, so nobody is
              asked a price they cannot know; asked for only when that fails. */}
          <div className="mt-8 max-w-prose text-sm text-sage">
            {lookup === "loading" ? (
              <p role="status">{t.begin.gettingPrices}</p>
            ) : pricesKnown && !editPrices ? (
              <p>
                {fmt(t.begin.todaysPrices, { gold: money(gold, currency), silver: money(silver, currency) })} ·{" "}
                <button id="change-prices" type="button" className={QUIET_LINK} onClick={() => setEditPrices(true)}>
                  {t.common.change}
                </button>
              </p>
            ) : null}
          </div>
          {showPriceFields ? (
            <div className="mt-2 space-y-4">
              {lookup === "failed" ? <p className="max-w-prose text-base text-ink">{t.begin.pricesFailed}</p> : null}
              <div className="grid gap-4 sm:max-w-md sm:grid-cols-2">
                <div>
                  <label className="label mb-1.5" htmlFor="gold">
                    {fmt(t.begin.goldGram, { currency })}
                  </label>
                  <NumberBox id="gold" value={goldPrice} onChange={setGoldPrice} />
                </div>
                <div>
                  <label className="label mb-1.5" htmlFor="silver">
                    {fmt(t.begin.silverGram, { currency })}
                  </label>
                  <NumberBox id="silver" value={silverPrice} onChange={setSilverPrice} />
                </div>
              </div>
            </div>
          ) : null}

          <Spacer />
          <div className={BAR}>
            {errorLine}
            <div className="flex flex-wrap gap-3">
              <button type="submit" className={NEXT} disabled={busy || lookup === "loading"}>
                {t.common.continue}
              </button>
            </div>
          </div>
        </form>
      ) : step === 1 && offerCarry && carry ? (
        <div className="flex flex-1 flex-col">
          <Question headingRef={heading} title={t.begin.haveTitle} />
          {/* What the calculator worked out, line by line, as a receipt reads. */}
          <section aria-labelledby="from-calculator" className="mt-6 max-w-xl">
            <h3 id="from-calculator" className="text-label font-semibold text-sage">
              {t.begin.fromCalculator}
            </h3>
            <ul className="mt-2 border-b border-mist">
              {carry.ledger.assets.map((a) => (
                <Line key={`a-${a.label}`} name={a.label} amount={money(a.amount, carry.ledger.currency)} />
              ))}
              {carry.ledger.liabilities.map((l) => (
                <Line key={`d-${l.label}`} name={l.label} amount={`−${money(l.amount, carry.ledger.currency)}`} />
              ))}
              {mine.payments.length ? (
                <Line
                  name={plural(t.begin.given, mine.payments.length, intl)}
                  amount={money(paymentsTotal(mine.payments), carry.ledger.currency)}
                />
              ) : null}
            </ul>
            {carry.ledger.currency !== currency ? (
              <p className="mt-4 max-w-prose border-s-2 border-brass ps-3 text-base text-ink">
                {fmt(t.begin.otherCurrency, { from: carry.ledger.currency, to: currency })}
              </p>
            ) : null}
          </section>
          {/* Typing something else, or skipping, stay small beside the one big button. */}
          <div className="mt-5 flex flex-wrap gap-x-8">
            <button type="button" className={"text-label " + QUIET_LINK} onClick={() => setAddOwn(true)}>
              {t.begin.addElse}
            </button>
            <button type="button" className={"text-label " + QUIET_LINK} disabled={busy} onClick={() => finish(false)}>
              {t.begin.skip}
            </button>
          </div>
          <Spacer />
          <div className={BAR}>
            {errorLine}
            <div className="flex flex-wrap gap-3">
              <button type="button" className={BACK} onClick={() => go(0)}>
                {t.common.back}
              </button>
              <button type="button" className={NEXT} disabled={busy} onClick={() => finish("calculator")}>
                {busy ? t.common.saving : t.begin.bringIn}
              </button>
            </div>
          </div>
        </div>
      ) : step === 1 ? (
        <form
          noValidate
          className="flex flex-1 flex-col"
          onSubmit={(e) => {
            e.preventDefault();
            if (assetCategory) go(2);
            else void finish(false);
          }}
        >
          <Question headingRef={heading} title={t.begin.haveTitle} body={t.begin.startWithOne} />
          {/* The guide's tiles, in its order. One is picked here, not several. */}
          <HaveTiles
            names={have.names}
            label={t.begin.whatItIs}
            isOn={(k) => k === kind}
            onPick={setKind}
            className="mt-6"
          />
          {kind === "more" ? (
            <div className="mt-5 sm:max-w-sm">
              <label className="label mb-1.5" htmlFor="akind">
                {t.assets.whatKind}
              </label>
              <select id="akind" className="field" value={rare} onChange={(e) => setRare(e.target.value as CategoryKey)}>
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
            <div className="mt-4">
              <HaveElsewhere kind={kind} line={have.pages[kind]} href={localePath(locale, kindMeta.href)} />
            </div>
          ) : null}
          {assetCategory ? (
            <div className="mt-5">
              <button type="button" className={"text-label " + QUIET_LINK} disabled={busy} onClick={() => finish(false)}>
                {t.begin.skip}
              </button>
            </div>
          ) : null}
          <Spacer />
          <div className={BAR}>
            {errorLine}
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                className={BACK}
                onClick={() => (carry && !assetSaved ? setAddOwn(false) : go(0))}
              >
                {t.common.back}
              </button>
              {/* Nothing to add for a kind counted on its own page: setup can end here. */}
              <button type="submit" className={NEXT} disabled={busy}>
                {assetCategory ? t.common.continue : busy ? t.common.saving : t.begin.skip}
              </button>
            </div>
          </div>
        </form>
      ) : (
        <form
          noValidate
          className="flex flex-1 flex-col"
          onSubmit={(e) => {
            e.preventDefault();
            void finish(true);
          }}
        >
          <Question headingRef={heading} Icon={HoldingIcon} title={kindName} />
          <div className="mt-6 space-y-5 sm:max-w-md">
            <AmountField
              id="aamount"
              label={fmt(t.begin.howMuch, { currency })}
              value={assetAmount}
              onChange={setAssetAmount}
              placeholder="0"
            />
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
          <div className="mt-5">
            <button type="button" className={"text-label " + QUIET_LINK} disabled={busy} onClick={() => finish(false)}>
              {t.begin.skip}
            </button>
          </div>
          <Spacer />
          <div className={BAR}>
            {errorLine}
            <div className="flex flex-wrap gap-3">
              <button type="button" className={BACK} onClick={() => go(1)}>
                {t.common.back}
              </button>
              <button type="submit" className={NEXT} disabled={busy}>
                {busy ? t.common.saving : t.begin.addFinish}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}

/** Back stays small at the start of the bar; the main action takes the rest. */
// The guide's own bar: at the foot of a phone screen, under the thumb, the
// main button filling it; from 640px simply the end of the question.
const BAR = "bottom-bar bottom-bar-inline -mx-gutter mt-8 sm:mx-0 sm:mt-10";
const BACK = "btn-ghost min-h-[52px] shrink-0 px-5 md:min-h-[48px]";
// Beside Back while its words fit there; on a line of its own when they do not (large text).
const NEXT = "btn-primary flex-1 px-6 sm:min-w-[12rem] sm:flex-none";

/** Where someone is in setup, as short segments: those reached filled. The words above say the same aloud. */
function Segments({ n, total }: { n: number; total: number }) {
  return (
    <ol className="mt-1 flex gap-1" aria-hidden>
      {Array.from({ length: total }, (_, i) => (
        <li
          key={i}
          className={"h-1 min-w-0 flex-1 rounded-full transition-colors duration-200 " + (i < n ? "bg-pine" : "bg-mist")}
        />
      ))}
    </ol>
  );
}

/** The question a screen asks, start-aligned, under the small picture of what it is about. */
function Question({
  headingRef,
  Icon,
  title,
  body,
}: {
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  Icon?: (p: { className?: string }) => React.ReactNode;
  title: string;
  body?: string;
}) {
  return (
    <div className="mt-8 sm:mt-10">
      {Icon ? <Icon className="mb-3 h-8 w-8 text-pine" /> : null}
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="break-words font-serif text-h1 leading-[1.15] text-ink outline-none sm:text-h1-lg"
      >
        {title}
      </h2>
      {body ? <p className="mt-2 max-w-prose text-base text-sage">{body}</p> : null}
    </div>
  );
}

/** One line of the calculator's figures: its name, and the amount at the end. */
function Line({ name, amount }: { name: string; amount: string }) {
  return (
    <li className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 border-t border-mist py-3">
      <span className="min-w-0 grow basis-[8rem] text-base text-ink">
        <bdi>{name}</bdi>
      </span>
      <span className="ms-auto whitespace-nowrap text-end font-serif text-lg font-medium text-ink nums">{amount}</span>
    </li>
  );
}

/** On a phone, the bar sits at the foot of the screen, under the thumb, however short the question. */
function Spacer() {
  return <div className="min-h-8 flex-1 sm:hidden" aria-hidden />;
}

/** A small chevron that turns when "Or another day" opens. */
function Chevron() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="h-4 w-4 shrink-0 transition-transform duration-200 group-open:rotate-180"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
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
