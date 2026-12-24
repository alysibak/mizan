"use client";

import { useLayoutEffect, type ComponentType, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSignedIn } from "@/components/useSignedIn";
import { BigFigure } from "@/components/home/Money";
import Stepper from "@/components/public/Stepper";
import {
  IconArrow,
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
  /** "Given {amount}", under the bar, once something is given. */
  given: string;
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

/** The night panel's one action: a light button. */
const ACTION = "btn-night w-full justify-between sm:w-auto sm:min-w-[16rem]";
/** A second way on, as a link on the night panel. */
const LINK =
  "inline-flex min-h-[44px] items-center text-label font-semibold text-pine underline decoration-1 underline-offset-[0.25em] hover:text-nightInk";

/**
 * The home page for someone coming back: their answer, or the question they
 * stopped at, a tap from carrying on, on the night panel Home uses, instead
 * of the door for someone new. Someone signed in is greeted too, with their
 * account one tap away. The figures come from this browser. The root layout
 * guesses before the first paint whether to show this or the Start button
 * (the "returning" class); this settles it once what is kept has been read.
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
    <h2 id="welcome-back" className="font-serif text-h2 text-nightInk">
      {labels.welcome}
    </h2>
  );

  // Before the page has loaded: the panel's place, held so nothing jumps.
  if (!hydrated) {
    return (
      <section className="hero min-h-[17rem] pb-6 md:pb-7" aria-labelledby="welcome-back">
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

  // Signed in: the account, a tap away beside what this phone holds.
  const account = signedIn ? (
    <Link href="/dashboard" className={LINK}>
      {labels.account}
    </Link>
  ) : null;

  /** The panel, with the zakat day at its foot and "Not you?" under it. */
  const panel = (body: ReactNode, fresh: boolean) => (
    <section aria-labelledby="welcome-back">
      <div className="hero pb-5 md:pb-6">
        {title}
        {body}
        {dayLine ? <p className="mt-5 border-t border-white/15 pt-4 text-sm text-nightSage">{dayLine}</p> : null}
      </div>
      {fresh ? (
        <button
          type="button"
          onClick={startAgain}
          className="mt-2 inline-flex min-h-[44px] items-center text-sm text-sage underline decoration-1 underline-offset-4 hover:text-ink"
        >
          {labels.fresh}
        </button>
      ) : null}
    </section>
  );

  // Signed in, nothing on this phone: the account is home.
  if (!onPhone) {
    return panel(
      <>
        <Link href="/dashboard" className={ACTION + " mt-5"}>
          {labels.account}
          <IconArrow className="h-5 w-5 shrink-0" />
        </Link>
        <p className="mt-1">
          <Link href={`${guidePath}?start`} className={LINK}>
            {labels.start}
          </Link>
        </p>
      </>,
      false,
    );
  }

  // Stopped part way through the questions: the one they were on.
  if (stoppedPartWay(guide)) {
    const Icon = ICON[guide.at];
    const question = labels.questions[guide.at];
    return panel(
      <>
        <p className="mt-3 text-label font-semibold text-nightSage nums">
          {fmt(labels.stopped, { n: guide.n, total: guide.total })}
        </p>
        <Stepper n={guide.n} total={guide.total} tone="night" className="mt-2.5" />
        {question ? (
          <p className="mt-5 flex items-start gap-3 text-lg font-semibold leading-snug text-nightInk">
            <Icon className="mt-0.5 h-6 w-6 shrink-0 text-gold" />
            {question}
          </p>
        ) : null}
        <Link href={guidePath} className={ACTION + " mt-5"}>
          {labels.carryOn}
          <IconArrow className="h-5 w-5 shrink-0" />
        </Link>
        <p className="mt-1 flex flex-wrap gap-x-6">
          {hasFigures ? (
            <a href={`${guidePath}?answer`} className={LINK}>
              {labels.see}
            </a>
          ) : null}
          {account}
        </p>
      </>,
      true,
    );
  }

  // Their answer, as they left it: the zakat in gold, and what is given of it.
  let figure: ReactNode = <p className="mt-3 font-serif text-display-sm leading-tight text-nightInk">{labels.saved}</p>;
  let giving: ReactNode = null;
  if (draft && hasFigures) {
    const { result, needsPrices, needsRates } = computeDraft(draft);
    const money = (n: number) => formatMoney(n, draft.currency, intl);
    const { year } = yearNow(my, draft, result.zakatDue, new Date());
    if (!needsPrices && !needsRates && year.due > 0) {
      const left = year.due - year.given;
      const share = Math.min(1, year.given / year.due);
      figure = (
        <>
          <p className="mt-3 text-label font-semibold text-nightSage">{labels.yours}</p>
          <p className="mt-2 text-gold">
            <BigFigure amount={year.due} currency={draft.currency} locale={intl} />
          </p>
        </>
      );
      // What is left is said once: by the figure itself until something is
      // given. Figures changed since the year was closed: neither can be said of them.
      if (year.given > 0.005 && !year.changed) {
        giving = (
          <div className="mt-4">
            <div className="bar" aria-hidden>
              <span className="bar-fill" style={{ width: `${Math.max(share * 100, 1.5)}%` }} />
            </div>
            {left > 0.005 ? (
              <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-label nums">
                <p className="text-nightSage">{fmt(labels.given, { amount: money(year.given) })}</p>
                <p className="font-semibold text-nightInk">{fmt(labels.stillToGive, { amount: money(left) })}</p>
              </div>
            ) : (
              <p className="mt-2 flex items-start gap-2 text-label font-semibold text-nightInk">
                <IconCheckCircle className="mt-px h-5 w-5 shrink-0 text-gold" />
                {labels.allGiven}
              </p>
            )}
          </div>
        );
      }
    } else if (!needsPrices && !needsRates) {
      figure = <p className="mt-3 font-serif text-display-sm leading-tight text-nightInk">{labels.none}</p>;
    }
  }

  return panel(
    <>
      {figure}
      {giving}
      {/* Whole-page links: the guide reads "?answer" or "?change" as it
          opens, which an in-app move would show it too late. */}
      <a href={`${guidePath}?answer`} className={ACTION + " mt-6"}>
        {labels.see}
        <IconArrow className="h-5 w-5 shrink-0" />
      </a>
      <p className="mt-1 flex flex-wrap gap-x-6">
        <a href={`${guidePath}?change`} className={LINK}>
          {labels.change}
        </a>
        {account}
      </p>
    </>,
    true,
  );
}
