"use client";

import { useState } from "react";
import CalendarButton from "@/components/CalendarButton";
import { CurrencySelect, useVisitorCurrency } from "@/components/public/VisitorCurrency";
import { Choice, MoneyInput } from "@/components/ZakatCalculator";
import { useHydrated } from "@/lib/client-store";
import { parseAmount, readerMark } from "@/lib/calculator";
import { ramadanStatus } from "@/lib/hijri";
import { eveningsCalendar } from "@/lib/ics";
import type { GoogleEvent } from "@/lib/google-calendar";
import { formatMoney } from "@/lib/money";
import { tenNightsPlan } from "@/lib/ten-nights";
import { track } from "@/lib/analytics";
import { LOCALE_INFO, fmt, localePath, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages/en";

/**
 * Spread a gift over the last ten nights of Ramadan, more on the odd nights
 * if wished, with a calendar reminder for each evening. Worked out in the
 * browser from today's date, so a plan made during Ramadan covers only the
 * nights still to come. Nothing is paid or stored.
 */
export default function TenNightsPlanner({
  locale,
  words: w,
}: {
  locale: Locale;
  words: Messages["ramadanPage"]["planner"];
}) {
  const hydrated = useHydrated();
  const [currency, setCurrency] = useVisitorCurrency();
  const [amount, setAmount] = useState("");
  const [oddWeight, setOddWeight] = useState(2);
  const intl = LOCALE_INFO[locale].intl;
  const mark = readerMark(intl);
  const total = parseAmount(amount, mark);
  const money = (n: number) => formatMoney(n, currency, intl);

  // Dates depend on today, so they are only drawn in the browser.
  const status = hydrated ? ramadanStatus(new Date()) : null;
  const from = status?.inRamadan && status.day ? status.day + 1 : 21;
  const plan = status ? tenNightsPlan(total, status.start, status.eid, oddWeight, from) : [];
  const evening = (day: string) =>
    new Date(`${day}T12:00:00Z`).toLocaleDateString(intl, {
      weekday: "short",
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    });

  function remind() {
    const ics = eveningsCalendar({
      uid: `nights-${status?.hijriYear ?? "ramadan"}`,
      time: "19:30",
      events: plan.map((n) => ({
        day: n.evening,
        summary: fmt(w.eventOne, { n: n.night, amount: money(n.amount) }),
        description: w.eventNote,
      })),
    });
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "last-ten-nights.ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    track("Reminder", { via: "ten-nights" });
  }
  // Google Calendar's link holds one event, and the file has one an evening
  // with its own amount: so one evening reminder, repeated each night of the
  // plan, with what to give on each night listed in its note.
  function nightsEvent(): GoogleEvent {
    const [first] = plan;
    return {
      title: plan.length > 1 ? w.eventEach : fmt(w.eventOne, { n: first.night, amount: money(first.amount) }),
      day: first.evening,
      time: "19:30",
      minutes: 15,
      repeat: plan.length > 1 ? `FREQ=DAILY;COUNT=${plan.length}` : undefined,
      details: [
        w.eventList,
        ...plan.map((n) => fmt(w.eventLine, { n: n.night, date: evening(n.evening), amount: money(n.amount) })),
        "",
        w.eventEnd,
        `${window.location.origin}${localePath(locale, "/ramadan")}`,
      ].join("\n"),
    };
  }

  return (
    <section className="card space-y-5 p-5 sm:p-6" aria-labelledby="nights-title">
      <div>
        <h2 id="nights-title" className="font-serif text-2xl text-ink">
          {w.title}
        </h2>
        <p className="mt-1 text-sm text-sage">{w.lede}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <CurrencySelect value={currency} onChange={setCurrency} label={w.currency} locale={locale} />
        <MoneyInput
          id="nights-amount"
          label={w.amount}
          currency={currency}
          value={amount}
          onChange={setAmount}
          intl={intl}
          decimal={mark}
        />
      </div>
      <fieldset>
        <legend className="label mb-2">{w.spread}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          <Choice
            name="nights-weight"
            checked={oddWeight === 2}
            onChange={() => setOddWeight(2)}
            title={w.odd}
            detail={w.oddDetail}
          />
          <Choice
            name="nights-weight"
            checked={oddWeight === 1}
            onChange={() => setOddWeight(1)}
            title={w.same}
          />
        </div>
      </fieldset>

      {plan.length > 0 ? (
        <>
          <ol className="divide-y divide-mist border-y border-mist" aria-label={w.list}>
            {plan.map((n) => (
              <li key={n.night} className="flex items-center justify-between gap-3 py-2.5">
                <span className="flex items-center gap-3">
                  <span
                    className={
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-medium nums " +
                      (n.odd ? "bg-brass text-surface" : "border border-mist text-sage")
                    }
                    aria-hidden
                  >
                    {n.night}
                  </span>
                  <span>
                    <span className="block text-sm font-medium text-ink">
                      {fmt(w.night, { n: n.night })}
                      {n.odd ? <span className="sr-only"> {w.oddNight}</span> : null}
                    </span>
                    <span className="block text-xs text-sage">{fmt(w.evening, { date: evening(n.evening) })}</span>
                  </span>
                </span>
                <span className="font-serif text-lg text-pine nums">{money(n.amount)}</span>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap items-center gap-3">
            <CalendarButton
              className="btn-primary px-5 py-3 text-base"
              label={w.remind}
              onDownload={remind}
              event={nightsEvent}
              onGoogle={() => track("Reminder", { via: "ten-nights" })}
              googleLabel={w.google}
              fileLabel={w.file}
            />
            <p className="text-xs text-sage">{w.dates}</p>
          </div>
        </>
      ) : hydrated && total > 0 ? (
        <p className="text-sm text-sage">{w.passed}</p>
      ) : null}
    </section>
  );
}
