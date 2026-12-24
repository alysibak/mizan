"use client";

import { useState } from "react";
import Link from "next/link";
import CalendarButton from "@/components/CalendarButton";
import Bold from "@/components/public/Bold";
import { CurrencySelect, useVisitorCurrency } from "@/components/public/VisitorCurrency";
import { MoneyInput } from "@/components/ZakatCalculator";
import { readerMark, typedNumber } from "@/lib/calculator";
import { useStoredState, useStoredValue } from "@/lib/client-store";
import {
  FASTS_KEY,
  KAFFARAH_FAST_DAYS,
  KAFFARAH_PEOPLE,
  OATH_FAST_DAYS,
  OATH_PEOPLE,
  costPerDay,
  count,
  fastsOwed,
  parseFasts,
} from "@/lib/fasts";
import { FITR_KEY, fitrEach as eachPerson, parseFitr } from "@/lib/fitr";
import { ramadanStatus } from "@/lib/hijri";
import { weeklyCalendar } from "@/lib/ics";
import { addDays, type GoogleEvent } from "@/lib/google-calendar";
import { formatMoney } from "@/lib/money";
import { LOCALE_INFO, counted, daysText, fmt, localePath, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages/en";

/** Why a fast was missed, in the order the buttons show them. */
const REASONS = ["ill", "period", "baby", "old", "broke", "oath"] as const;

function download(name: string, body: string) {
  const url = URL.createObjectURL(new Blob([body], { type: "text/calendar;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function DaysInput({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="label mb-1.5" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min="0"
        step="1"
        className="field text-lg nums"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function Done({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-base">
      <input type="checkbox" className="h-5 w-5 accent-pine" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

/**
 * Fasts owed from past Ramadans: why they were missed and what follows, a
 * count of days made up, and fidya and kaffarah worked out from what feeding
 * one person costs. Kept on this phone; My zakat reminds until it is done.
 */
export default function FastsHelper({ locale, words }: { locale: Locale; words: Messages["fastsPage"] }) {
  const w = words.helper;
  const intl = LOCALE_INFO[locale].intl;
  const [currency, setCurrency] = useVisitorCurrency();
  const [kept, save] = useStoredState(FASTS_KEY, parseFasts);
  const fitr = parseFitr(useStoredValue(FITR_KEY));
  const [reason, setReason] = useState<(typeof REASONS)[number] | null>(null);
  const money = (n: number) => formatMoney(n, currency, intl);
  const owed = fastsOwed(kept, costPerDay(kept));
  // The one amount typed here is kept with the decimal mark this reader types.
  const pageMark = readerMark(intl);
  // The amount the Zakat al-Fitr page has for each person, offered as a day's food.
  const fitrEach = eachPerson(fitr);
  const total = count(kept.owed);
  const set = (patch: Partial<typeof kept>) => save({ ...kept, ...patch });
  const chosen = reason ? words.reasons[reason] : null;
  // Ask only for what the reason calls for, plus anything already kept: someone
  // who was ill for a week sees one box, not five.
  const showMakeUp = (reason !== "old" && reason !== "oath") || count(kept.owed) > 0;
  const showFidya = reason === "old" || count(kept.fidyaDays) > 0;
  const showKaffarah = reason === "broke" || count(kept.kaffarah) > 0;
  const showOaths = reason === "oath" || count(kept.oaths) > 0;
  const showFood = showFidya || showKaffarah || showOaths;

  // Mondays and Thursdays from today until Ramadan (for a year, during it).
  function makeUpDays() {
    const today = new Date();
    const utc = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
    const ramadan = ramadanStatus(utc);
    const until = new Date(utc.getTime() + Math.max(7, ramadan.inRamadan ? 365 : ramadan.daysUntil) * 86_400_000);
    return { start: utc.toISOString().slice(0, 10), until: until.toISOString().slice(0, 10) };
  }
  function remind() {
    const { start, until } = makeUpDays();
    download(
      "make-up-fasts.ics",
      weeklyCalendar({
        start,
        until,
        days: ["MO", "TH"],
        summary: w.eventTitle,
        description: w.eventNote,
        alarm: fmt(w.eventAlarm, { title: w.eventTitle }),
        uid: "mizan-make-up-fasts",
      }),
    );
  }
  // The file's own weekly repeat, through Google Calendar's link on Android.
  // It starts on the first Monday or Thursday, so the repeat and its first
  // day agree.
  function makeUpEvent(): GoogleEvent {
    const { start, until } = makeUpDays();
    let day = start;
    while (![1, 4].includes(new Date(`${day}T00:00:00Z`).getUTCDay())) day = addDays(day, 1);
    return {
      title: w.eventTitle,
      day,
      repeat: `FREQ=WEEKLY;BYDAY=MO,TH;UNTIL=${until.replace(/-/g, "")}`,
      details: `${w.eventNote} ${window.location.origin}${localePath(locale, "/fasts")}`,
    };
  }

  return (
    <div className="space-y-6">
      {/* The question and its answers on the page, as the guide asks its own: no box around the boxes. */}
      <section aria-labelledby="why-title">
        <h2 id="why-title" className="font-serif text-h2 text-ink">
          {w.whyTitle}
        </h2>
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {REASONS.map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={reason === key}
              onClick={() => setReason(reason === key ? null : key)}
              className={
                "min-h-[56px] rounded-tile border px-4 py-3 text-start text-base font-medium text-ink transition-colors " +
                (reason === key ? "border-pine bg-pine/[0.06] shadow-[inset_0_0_0_1px_rgb(var(--c-pine))]" : "border-mist bg-surface hover:border-edge")
              }
            >
              {words.reasons[key].label}
            </button>
          ))}
        </div>
        {chosen ? (
          <p className="mt-5 border-s-2 border-pine py-1 ps-4 text-base leading-relaxed text-ink" role="status">
            {chosen.answer}
          </p>
        ) : null}
      </section>

      {showMakeUp ? (
        <section className="card space-y-5 px-gutter py-5 sm:p-7" aria-labelledby="make-up-title">
          <h2 id="make-up-title" className="font-serif text-h2 text-ink">
            {w.makeUpTitle}
          </h2>
          <div className="sm:max-w-xs">
            <DaysInput id="fasts-owed" label={w.howMany} value={kept.owed} onChange={(v) => set({ owed: v })} />
            <p className="mt-1.5 text-sm text-sage">{w.notSure}</p>
          </div>
          {total > 0 ? (
            <div className="space-y-3 border-t border-mist pt-4">
              <div className="bar" aria-hidden>
                {kept.madeUp > 0 ? (
                  <span className="bar-fill" style={{ width: `${Math.min(100, Math.round((kept.madeUp / total) * 100))}%` }} />
                ) : null}
              </div>
              <p className="text-lg font-semibold text-ink nums" aria-live="polite">
                {owed.left > 0
                  ? `${counted(w.left, owed.left, intl)} · ${counted(w.madeUp, Math.min(kept.madeUp, total), intl)}`
                  : w.allDone}
              </p>
              <div className="flex flex-wrap gap-3">
                {owed.left > 0 ? (
                  <button type="button" className="btn-primary px-5" onClick={() => set({ madeUp: kept.madeUp + 1 })}>
                    {w.madeOne}
                  </button>
                ) : null}
                {kept.madeUp > 0 ? (
                  <button type="button" className="btn-ghost px-5" onClick={() => set({ madeUp: kept.madeUp - 1 })}>
                    {w.undo}
                  </button>
                ) : null}
                {owed.left > 0 ? (
                  <CalendarButton
                    className="btn-ghost px-5"
                    label={w.remind}
                    onDownload={remind}
                    event={makeUpEvent}
                    googleLabel={w.google}
                    fileLabel={w.file}
                  />
                ) : null}
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {showFood ? (
        <section className="card space-y-5 px-gutter py-5 sm:p-7" aria-labelledby="food-title">
          <h2 id="food-title" className="font-serif text-h2 text-ink">
            {w.foodTitle}
          </h2>
          <p className="text-base text-sage">{w.foodLede}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <CurrencySelect value={currency} onChange={setCurrency} label={w.currency} locale={locale} />
            <MoneyInput
              id="fasts-per-day"
              label={w.perDay}
              currency={currency}
              value={kept.perDay}
              onChange={(v) => set({ perDay: v, decimal: pageMark })}
              intl={intl}
              decimal={kept.decimal ?? "."}
            />
          </div>
          {!kept.perDay && fitrEach > 0 ? (
            <button
              type="button"
              className="inline-flex min-h-[44px] items-center text-start text-label font-semibold text-pine underline decoration-pine/40 underline-offset-4 hover:decoration-pine"
              onClick={() => set({ perDay: typedNumber(fitrEach, pageMark), decimal: pageMark })}
            >
              {fmt(w.useFitr, { amount: money(fitrEach) })}
            </button>
          ) : null}

          {showFidya ? (
          <div className="space-y-3 border-t border-mist pt-4">
            <h3 className="font-serif text-xl text-ink">{w.fidyaTitle}</h3>
            <div className="sm:max-w-xs">
              <DaysInput
                id="fasts-fidya-days"
                label={w.fidyaDays}
                value={kept.fidyaDays}
                onChange={(v) => set({ fidyaDays: v, fidyaGiven: false })}
              />
            </div>
            {owed.fidya > 0 ? (
              <>
                <p className="text-lg font-medium text-ink nums">
                  {fmt(counted(w.fidyaTotal, count(kept.fidyaDays), intl), { amount: money(owed.fidya) })}
                </p>
                <Done checked={kept.fidyaGiven} onChange={(v) => set({ fidyaGiven: v })} label={w.given} />
              </>
            ) : null}
          </div>

          ) : null}

          {showKaffarah ? (
          <div className="space-y-3 border-t border-mist pt-4">
            <h3 className="font-serif text-xl text-ink">{w.kaffarahTitle}</h3>
            <div className="sm:max-w-xs">
              <DaysInput
                id="fasts-kaffarah"
                label={w.kaffarahDays}
                value={kept.kaffarah}
                onChange={(v) => set({ kaffarah: v, kaffarahDone: false })}
              />
            </div>
            {owed.kaffarahDays > 0 ? (
              <>
                <p className="text-base text-ink nums">
                  <Bold text={fmt(w.kaffarahFast, { days: daysText(owed.kaffarahDays, intl), each: KAFFARAH_FAST_DAYS })} />{" "}
                  {fmt(owed.kaffarahFood > 0 ? w.kaffarahFeedCost : w.kaffarahFeed, {
                    people: counted(w.people, count(kept.kaffarah) * KAFFARAH_PEOPLE, intl),
                    amount: money(owed.kaffarahFood),
                  })}
                </p>
                <Done checked={kept.kaffarahDone} onChange={(v) => set({ kaffarahDone: v })} label={w.done} />
              </>
            ) : null}
          </div>

          ) : null}

          {showOaths ? (
          <div className="space-y-3 border-t border-mist pt-4">
            <h3 className="font-serif text-xl text-ink">{w.oathsTitle}</h3>
            <div className="sm:max-w-xs">
              <DaysInput id="fasts-oaths" label={w.oaths} value={kept.oaths} onChange={(v) => set({ oaths: v, oathsDone: false })} />
            </div>
            {owed.oathDays > 0 ? (
              <>
                <p className="text-base text-ink nums">
                  <Bold
                    text={fmt(owed.oathFood > 0 ? w.oathFeedCost : w.oathFeed, {
                      people: counted(w.people, count(kept.oaths) * OATH_PEOPLE, intl),
                      each: OATH_PEOPLE,
                      amount: money(owed.oathFood),
                    })}
                  />{" "}
                  {fmt(w.oathFast, { days: daysText(owed.oathDays, intl), each: OATH_FAST_DAYS })}
                </p>
                <Done checked={kept.oathsDone} onChange={(v) => set({ oathsDone: v })} label={w.done} />
              </>
            ) : null}
          </div>
          ) : null}
          <p className="text-sm text-sage">
            {w.giveTo}{" "}
            <Link href={localePath(locale, "/give")} className="font-semibold text-pine underline decoration-pine/40 underline-offset-4 hover:decoration-pine">
              {w.whereToGive}
            </Link>
          </p>
        </section>
      ) : (
        <p className="text-base text-sage">{w.otherReasons}</p>
      )}
    </div>
  );
}
