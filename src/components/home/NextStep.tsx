"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { setStoredValue, useHydrated, useStoredValue } from "@/lib/client-store";
import { sendJson } from "@/lib/client-fetch";
import { readableDay } from "@/lib/dates";
import { fmt } from "@/i18n/config";
import { plural, useAppText } from "@/components/AppText";
import InstallHint, { useInstallHint } from "@/components/InstallHint";
import { usePhoneHasFigures } from "@/components/FromThisPhone";
import { IconArrow } from "@/components/icons";

const CHECKLIST_KEY = "mizan-checklist-dismissed";
const LETTER_KEY = "mizan-letter-dismissed";

type Item = { done: boolean; label: string; href: string };

/** A next step's frame: a card, its heading, a line, then what to do. */
function Step({
  eyebrow,
  title,
  titleId,
  children,
  aside,
}: {
  eyebrow?: string;
  title: string;
  titleId?: string;
  children: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <section aria-labelledby={titleId} className="card px-gutter py-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
          <h2 id={titleId} className={"font-serif text-xl leading-snug text-ink" + (eyebrow ? " mt-0.5" : "")}>
            {title}
          </h2>
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

/**
 * Home's one next step, at most: the first that applies of old gold and
 * silver prices, figures waiting on this phone, closing the year as the zakat
 * day nears, the welcome after setup, what is left of getting started, last
 * year's letter, and putting Mizan on the home screen.
 */
export default function NextStep({
  prices = null,
  offerPhone = false,
  close = null,
  welcome = null,
  checklist = null,
  letter = null,
  currency,
}: {
  /** Prices too old, or never fetched, to trust the minimum (nisab). */
  prices?: { reason: "defaults" | "never" | "aged" | null; ageDays: number | null } | null;
  /** Whether figures worked out on this phone may be offered (not in the demo). */
  offerPhone?: boolean;
  /** The zakat day is near or here: close the year, step by step. */
  close?: { payable: boolean } | null;
  /** Setup just finished; something was added in it, or not. */
  welcome?: { hasAssets: boolean } | null;
  /** Getting started, when the account can still do it (not the demo). */
  checklist?: Item[] | null;
  /** Last year's letter to this year. */
  letter?: { id: string; takenAt: string; text: string } | null;
  currency: string;
}) {
  const router = useRouter();
  const hydrated = useHydrated();
  const { t, intl, dates } = useAppText();
  const n = t.notices;
  const h = t.home;
  const phoneFigures = usePhoneHasFigures();
  const checklistDismissed = useStoredValue(CHECKLIST_KEY) === "1";
  const letterDismissed = useStoredValue(LETTER_KEY);
  const install = useInstallHint().show;
  const [pricesHidden, setPricesHidden] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [priceError, setPriceError] = useState<string | null>(null);

  /** Fetch today's gold and silver prices and save them, in one tap. */
  async function applyTodaysPrices() {
    setUpdating(true);
    setPriceError(null);
    const res = await fetch(`/api/metals?currency=${encodeURIComponent(currency)}`).catch(() => null);
    const data = (await res?.json().catch(() => null)) as {
      goldPricePerGram?: number;
      silverPricePerGram?: number;
    } | null;
    if (!res?.ok || !data?.goldPricePerGram || !data.silverPricePerGram) {
      setUpdating(false);
      setPriceError(n.pricesFailed);
      return;
    }
    const saved = await sendJson(
      "/api/settings/metals",
      "PUT",
      { goldPricePerGram: data.goldPricePerGram, silverPricePerGram: data.silverPricePerGram },
      n.pricesNotSaved,
    );
    setUpdating(false);
    if (!saved.ok) {
      setPriceError(saved.error);
      return;
    }
    router.refresh();
  }

  const remaining = checklist?.filter((i) => !i.done) ?? [];
  const step =
    prices && !pricesHidden
      ? "prices"
      : offerPhone && phoneFigures
        ? "phone"
        : close
          ? "close"
          : welcome
            ? "welcome"
            : hydrated && checklist && !checklistDismissed && remaining.length > 0
              ? "checklist"
              : hydrated && letter && letterDismissed !== letter.id
                ? "letter"
                : install
                  ? "install"
                  : null;

  const quiet = "inline-flex min-h-[44px] items-center text-label text-sage hover:text-ink";
  const link = "inline-flex min-h-[44px] items-center text-label font-semibold text-pine hover:text-ink";

  switch (step) {
    case "prices":
      // One button does it; typing prices by hand, or leaving it for now, stays small.
      return (
        <Step title={prices?.reason === "aged" ? n.updateTitle : n.getTitle} titleId="prices-title">
          <p className="mt-1.5 text-base text-sage">
            {prices?.reason === "aged" ? fmt(n.agedBody, { days: prices.ageDays ?? "30+" }) : n.neededBody}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1">
            <button type="button" className="btn-primary" disabled={updating} onClick={() => void applyTodaysPrices()}>
              {updating ? n.getting : n.useToday}
            </button>
            <Link href="/settings#metal-prices" className={link}>
              {n.typeThem}
            </Link>
            <button type="button" className={quiet} onClick={() => setPricesHidden(true)}>
              {n.notNow}
            </button>
          </div>
          {priceError ? (
            <p className="mt-2 text-sm text-danger" role="alert">
              {priceError}
            </p>
          ) : null}
        </Step>
      );

    case "phone":
      return (
        <Link href="/assets#from-phone" className="card flex min-h-[64px] items-center justify-between gap-4 px-gutter py-5 transition-colors hover:border-pine">
          <span className="text-base font-semibold text-ink">{t.fromPhone.notice}</span>
          <IconArrow className="h-5 w-5 shrink-0 text-pine" />
        </Link>
      );

    case "close":
      return (
        <Step eyebrow={h.whenComes} title={h.stepByStep} titleId="close-title">
          <p className="mt-1.5 text-base text-sage">{h.stepsIntro}</p>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1">
            <Link href="/tools/reckoning-night" className="btn-ghost">
              {h.start}
            </Link>
            {close?.payable ? (
              <Link href="/year#freeze-year" className={link}>
                {h.lastStep}
              </Link>
            ) : null}
          </div>
        </Step>
      );

    case "welcome":
      return (
        <Step eyebrow={n.ready} title={n.setUp} titleId="welcome-title">
          <p className="mt-1.5 text-base text-sage">{welcome?.hasAssets ? n.addElse : n.addSavings}</p>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1">
            <Link href="/assets/new" className="btn-ghost">
              {welcome?.hasAssets ? n.addMore : h.addOwn}
            </Link>
            <button type="button" className={quiet} onClick={() => router.replace("/dashboard", { scroll: false })}>
              {t.common.dismiss}
            </button>
          </div>
        </Step>
      );

    case "checklist":
      return (
        <Step
          eyebrow={n.gettingStarted}
          title={plural(n.left, remaining.length, intl)}
          titleId="checklist-title"
          aside={
            <button type="button" className={quiet + " -me-2 shrink-0 px-2"} onClick={() => setStoredValue(CHECKLIST_KEY, "1")}>
              {t.common.dismiss}
            </button>
          }
        >
          {/* Only what is left: the count above already says how much is done. */}
          <ul className="mt-3">
            {remaining.map((item) => (
              <li key={item.label} className="border-t border-mist">
                <Link href={item.href} className="flex min-h-[48px] items-center justify-between gap-3 py-2 text-label font-semibold text-pine hover:text-ink">
                  {item.label}
                  <IconArrow className="h-4 w-4 shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        </Step>
      );

    case "letter":
      return letter ? (
        <Step
          title={t.letter.title}
          titleId="letter-title"
          aside={
            <button type="button" className={quiet + " -me-2 shrink-0 px-2"} onClick={() => setStoredValue(LETTER_KEY, letter.id)}>
              {t.common.dismiss}
            </button>
          }
        >
          <p className="text-sm text-sage">{fmt(t.letter.written, { date: readableDay(letter.takenAt, dates) })}</p>
          <p className="mt-3 whitespace-pre-wrap font-serif text-lg leading-relaxed text-ink">{letter.text}</p>
          <Link href={`/year/snapshots/${letter.id}`} className={link + " mt-1"}>
            {t.letter.open}
          </Link>
        </Step>
      ) : null;

    case "install":
      return <InstallHint pitch={n.installPitch} className="rounded-card bg-surface" />;

    default:
      return null;
  }
}
