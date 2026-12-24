"use client";

import { useLayoutEffect, type ComponentType } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSignedIn } from "@/components/useSignedIn";
import {
  IconBalance,
  IconBank,
  IconCash,
  IconChart,
  IconCheckCircle,
  IconCoins,
  IconGoldBar,
  IconNecklace,
  IconReceipt,
} from "@/components/icons";
import {
  CALC_STORAGE_KEY,
  VISITOR_CURRENCY_KEY,
  computeDraft,
  draftIsEmpty,
  emptyDraft,
  parseDraft,
} from "@/lib/calculator";
import { readStoredValue, setStoredValue, useHydrated, useStoredValue } from "@/lib/client-store";
import { GUIDE_KEY, isReturning, parseGuideState, stoppedPartWay, type GuideStep } from "@/lib/guide-state";
import { BACKUP_KEYS, MY_KEY, nextZakatDay, parseMy } from "@/lib/my-zakat";
import { formatMoney } from "@/lib/money";
import { yearNow } from "@/lib/zakat-year";
import { LOCALE_INFO, fmt, localePath, type Locale } from "@/i18n/config";

export interface WelcomeBackLabels {
  welcome: string;
  /** "You stopped at step {n} of {total}." */
  stopped: string;
  carryOn: string;
  see: string;
  change: string;
  /** "Your zakat this year", above the figure. */
  yours: string;
  none: string;
  /** For an answer that still needs today's prices, or a rate. */
  saved: string;
  /** "Still to give: {amount}". */
  stillToGive: string;
  allGiven: string;
  /** "Your zakat day: {day}. Next: {date}." */
  day: string;
  /** "Not you? Start again", for a phone shared in a family. */
  fresh: string;
  /** "My account", for someone signed in. */
  account: string;
  /** The guide's start, offered to someone signed in with nothing on this phone. */
  start: string;
  /** Asked before the figures are cleared. */
  clearConfirm: string;
  /** Asked next, about what My zakat and the tools keep. */
  clearMine: string;
  /** Each question's title, to show where they stopped. */
  questions: Partial<Record<GuideStep, string>>;
}

/** What My zakat and the tools keep beside the figures: it may be somebody's record of years. */
const RECORDS = BACKUP_KEYS.filter((k) => k !== CALC_STORAGE_KEY && k !== GUIDE_KEY && k !== VISITOR_CURRENCY_KEY);

const ICON: Record<GuideStep, ComponentType<{ className?: string }>> = {
  have: IconCheckCircle,
  cash: IconCash,
  bank: IconBank,
  gold: IconGoldBar,
  jewellery: IconNecklace,
  silver: IconCoins,
  more: IconChart,
  debts: IconReceipt,
  nisab: IconBalance,
  result: IconCheckCircle,
};

/** Large, but never wider than a phone: longer amounts step down a size. */
function figureSize(text: string): string {
  if (text.length <= 9) return "text-5xl sm:text-6xl";
  if (text.length <= 13) return "text-4xl sm:text-5xl";
  return "text-3xl sm:text-4xl";
}

function Arrow() {
  return (
    <span className="ms-2 inline-block rtl:rotate-180" aria-hidden>
      →
    </span>
  );
}

/**
 * The home page for someone coming back: their answer, or the question they
 * stopped at, a tap from carrying on, instead of the door for someone new.
 * Someone signed in is greeted too, with their account one tap away. The
 * figures come from this browser. The root layout guesses before the first
 * paint whether to show this or the Start button (the "returning" class);
 * this settles it once what is kept has been read.
 */
export default function WelcomeBack({ locale, labels }: { locale: Locale; labels: WelcomeBackLabels }) {
  const hydrated = useHydrated();
  const router = useRouter();
  const signedIn = useSignedIn();
  const draftRaw = useStoredValue(CALC_STORAGE_KEY);
  const guideRaw = useStoredValue(GUIDE_KEY);
  const myRaw = useStoredValue(MY_KEY);

  const draft = hydrated ? parseDraft(draftRaw) : null;
  const hasFigures = draft !== null && !draftIsEmpty(draft);
  const guide = hydrated ? parseGuideState(guideRaw) : null;
  const onPhone = hydrated && isReturning(guide, hasFigures);
  const returning = onPhone || (hydrated && signedIn);

  // Before the paint, so arriving here from another page (where the guess
  // was not made) never shows the Start button first.
  useLayoutEffect(() => {
    if (hydrated) document.documentElement.classList.toggle("returning", returning);
  }, [hydrated, returning]);

  const title = (
    <h2 id="welcome-back" className="font-serif text-2xl leading-snug text-ink sm:text-3xl">
      {labels.welcome}
    </h2>
  );

  // Before the page has loaded: the card's place, held so nothing jumps.
  if (!hydrated) {
    return (
      <section className="card min-h-[16rem] p-5 sm:p-6" aria-labelledby="welcome-back">
        {title}
      </section>
    );
  }
  if (!returning) return null;

  const intl = LOCALE_INFO[locale].intl;
  const guidePath = localePath(locale, "/guide");

  // Someone else on this phone, or a fresh start: the figures and the guide's
  // place go (the currency and today's prices stay), and the guide opens at
  // its beginning, with what to have ready. My zakat and the tools are asked
  // about by themselves: the next person should not read who was given what,
  // and nobody should lose their record of it by a tap meant for the figures.
  function startAgain() {
    if (!window.confirm(labels.clearConfirm)) return;
    const old = parseDraft(readStoredValue(CALC_STORAGE_KEY));
    setStoredValue(
      CALC_STORAGE_KEY,
      old
        ? JSON.stringify({
            ...emptyDraft(old.currency, old.decimal),
            goldPrice: old.goldPrice,
            silverPrice: old.silverPrice,
            pricesAsOf: old.pricesAsOf,
          })
        : null,
    );
    setStoredValue(GUIDE_KEY, null);
    if (RECORDS.some((k) => readStoredValue(k) !== null) && window.confirm(labels.clearMine)) {
      for (const k of RECORDS) setStoredValue(k, null);
    }
    router.push(`${guidePath}?start`);
  }
  const fresh = (
    <p className="mt-4 border-t border-mist pt-2">
      <button
        type="button"
        onClick={startAgain}
        className="inline-flex min-h-[44px] items-center text-sm text-sage underline underline-offset-4 hover:text-ink"
      >
        {labels.fresh}
      </button>
    </p>
  );
  const primary = "btn-primary mt-5 flex w-full items-center justify-center px-6 py-4 text-lg sm:w-auto sm:inline-flex";
  const secondary = "inline-flex min-h-[44px] items-center text-base font-medium text-pine underline underline-offset-4";
  // Signed in: the account, a tap away beside what this phone holds.
  const account = signedIn ? (
    <p className="mt-3">
      <Link href="/dashboard" className="btn-ghost flex w-full items-center justify-center px-6 py-3 text-base sm:w-auto sm:inline-flex">
        {labels.account}
        <Arrow />
      </Link>
    </p>
  ) : null;

  // Their zakat day, as chosen on the answer or in My zakat.
  const my = parseMy(myRaw);
  const { zakatDay } = my;
  let dayLine: string | null = null;
  if (zakatDay) {
    const next = nextZakatDay(zakatDay, new Date());
    let hijri = "";
    try {
      hijri = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : intl, {
        calendar: "islamic-umalqura",
        day: "numeric",
        month: "long",
        timeZone: "UTC",
      }).format(next);
    } catch {
      /* no Islamic calendar here: the date alone */
    }
    const date = next.toLocaleDateString(intl, { dateStyle: "long", timeZone: "UTC" });
    dayLine = hijri ? fmt(labels.day, { day: hijri, date }) : null;
  }

  // Signed in, nothing on this phone: the account is home.
  if (!onPhone) {
    return (
      <section className="card border-2 border-pine/50 p-5 sm:p-6" aria-labelledby="welcome-back">
        {title}
        <Link href="/dashboard" className={primary}>
          {labels.account}
          <Arrow />
        </Link>
        <p className="mt-2">
          <Link href={`${guidePath}?start`} className={secondary}>
            {labels.start}
          </Link>
        </p>
        {dayLine ? <p className="mt-3 text-sm text-sage">{dayLine}</p> : null}
      </section>
    );
  }

  // Stopped part way through the questions: the one they were on.
  if (stoppedPartWay(guide)) {
    const Icon = ICON[guide.at];
    const question = labels.questions[guide.at];
    const share = Math.max(0.08, Math.min(1, guide.n / Math.max(1, guide.total)));
    return (
      <section className="card border-2 border-pine/50 p-5 sm:p-6" aria-labelledby="welcome-back">
        {title}
        <p className="mt-2 text-base text-sage nums">{fmt(labels.stopped, { n: guide.n, total: guide.total })}</p>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-mist" aria-hidden>
          <div className="h-full bg-pine" style={{ width: `${Math.round(share * 100)}%` }} />
        </div>
        {question ? (
          <p className="mt-4 flex items-center gap-3 text-lg font-medium leading-snug text-ink">
            <span
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-pine/30 bg-pine/5 text-pine"
              aria-hidden
            >
              <Icon className="h-6 w-6" />
            </span>
            {question}
          </p>
        ) : null}
        <Link href={guidePath} className={primary}>
          {labels.carryOn}
          <Arrow />
        </Link>
        {hasFigures ? (
          <p className="mt-2">
            <a href={`${guidePath}?answer`} className={secondary}>
              {labels.see}
            </a>
          </p>
        ) : null}
        {account}
        {dayLine ? <p className="mt-3 text-sm text-sage">{dayLine}</p> : null}
        {fresh}
      </section>
    );
  }

  // Their answer, as they left it.
  let figure: { label: string; amount: string | null; status: string | null } = {
    label: labels.saved,
    amount: null,
    status: null,
  };
  if (draft && hasFigures) {
    const { result, needsPrices, needsRates } = computeDraft(draft);
    const money = (n: number) => formatMoney(n, draft.currency, intl);
    const { year } = yearNow(my, draft, result.zakatDue, new Date());
    if (needsPrices || needsRates) figure = { label: labels.saved, amount: null, status: null };
    else if (year.due > 0) {
      const left = year.due - year.given;
      figure = {
        label: labels.yours,
        amount: money(year.due),
        // Figures changed since the year was closed: neither can be said of them.
        status: year.changed
          ? null
          : left > 0.005
            ? fmt(labels.stillToGive, { amount: money(left) })
            : labels.allGiven,
      };
    } else figure = { label: labels.none, amount: null, status: null };
  }

  return (
    <section className="card border-2 border-pine/50 p-5 sm:p-6" aria-labelledby="welcome-back">
      {title}
      {figure.amount ? (
        <>
          <p className="mt-3 text-base font-medium text-sage">{figure.label}</p>
          <p className={"mt-1 font-serif leading-none tracking-tight text-pine nums " + figureSize(figure.amount)}>
            {figure.amount}
          </p>
          {figure.status ? <p className="mt-2 text-base text-ink nums">{figure.status}</p> : null}
        </>
      ) : (
        <p className="mt-3 font-serif text-2xl text-pine">{figure.label}</p>
      )}
      {/* Whole-page links: the guide reads "?answer" or "?change" as it
          opens, which an in-app move would show it too late. */}
      <a href={`${guidePath}?answer`} className={primary}>
        {labels.see}
        <Arrow />
      </a>
      <p className="mt-2">
        <a href={`${guidePath}?change`} className={secondary}>
          {labels.change}
        </a>
      </p>
      {account}
      {dayLine ? <p className="mt-3 text-sm text-sage">{dayLine}</p> : null}
      {fresh}
    </section>
  );
}
