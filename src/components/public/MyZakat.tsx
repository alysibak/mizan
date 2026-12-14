"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSignedIn } from "@/components/useSignedIn";
import CalendarButton from "@/components/CalendarButton";
import InstallHint from "@/components/InstallHint";
import MovePhone, { MoveFromLink } from "@/components/public/MovePhone";
import { IconCheckCircle, IconHeart, IconQuestion, IconTick, IconYear } from "@/components/icons";
import { PAGE_ICONS } from "@/components/pageIcons";
import { useVisitorCurrency } from "@/components/public/VisitorCurrency";
import { useMyDraft } from "@/components/public/useMyDraft";
import { BalanceScale } from "@/components/public/Visuals";
import { MoneyInput } from "@/components/ZakatCalculator";
import { computeDraft, decimalMarkFor, parseAmount } from "@/lib/calculator";
import { readStoredValue, setStoredValue, useHydrated, useStoredState, useStoredValues } from "@/lib/client-store";
import { HIJRI_MONTHS, gregorianToHijri, ramadanStatus } from "@/lib/hijri";
import { daysCalendar } from "@/lib/ics";
import type { GoogleEvent } from "@/lib/google-calendar";
import { formatMoney } from "@/lib/money";
import {
  MY_KEY,
  addPayment,
  backupFile,
  closeYear,
  comingZakatDay,
  daysUntil,
  draftAmount,
  hijriYearOf,
  monthlyPlan,
  nextZakatDay,
  overdueDays,
  parseMy,
  readBackup,
  removePayment,
  summaryText,
  todos,
  zakatDays,
  type MyZakat,
  type ZakatDay,
  comparedToLastYear,
  islamicYearEvents,
} from "@/lib/my-zakat";
import { PHONE_KEYS, phoneDues, phoneLines } from "@/lib/phone-features";
import ReminderButton from "@/components/ReminderButton";
import { fmt } from "@/i18n/config";
import type { Messages } from "@/i18n/messages/en";

type ReminderLabels = Messages["common"]["reminders"];

const INTL = "en-CA";
const longDate = (d: Date) =>
  d.toLocaleDateString(INTL, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const shortDay = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString(INTL, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const monthDay = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString(INTL, { day: "numeric", month: "short", timeZone: "UTC" });
const isoToday = () => {
  const t = new Date();
  return new Date(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate())).toISOString().slice(0, 10);
};

/** Links that sit quietly under a step's one big button. */
const QUIET = "inline-flex min-h-[44px] items-center text-base font-medium text-pine hover:underline";

const RAMADAN_DAY: ZakatDay = { month: 9, day: 1 };

/** What the figure at the top and the numbered steps already say. */
const SAID_ABOVE = new Set(["work", "ledger", "give", "day", "soon", "prices"]);

function download(name: string, body: string, type: string) {
  const url = URL.createObjectURL(new Blob([body], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** The figure as large as it fits: short amounts very large, long ones smaller. */
function bigFigure(text: string): string {
  if (text.length <= 8) return "text-6xl";
  if (text.length <= 11) return "text-5xl";
  if (text.length <= 14) return "text-4xl";
  return "text-3xl";
}

function Card({ id, title, children, className = "" }: { id: string; title: string; children: React.ReactNode; className?: string }) {
  return (
    <section id={id} className={"card scroll-mt-24 p-5 sm:p-6 " + className} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="font-serif text-2xl text-ink">
        {title}
      </h2>
      {children}
    </section>
  );
}

/**
 * One of the numbered steps, drawn as the answer's are. A step that is done
 * shows a tick where its number was.
 */
function Step({
  id,
  n,
  title,
  done = false,
  className = "",
  children,
}: {
  id: string;
  n: number;
  title: string;
  done?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <li className={className}>
      <section id={id} className="scroll-mt-24 border-2 border-mist bg-surface p-4 sm:p-5" aria-labelledby={`${id}-title`}>
        <div className="flex items-center gap-3">
          <span
            className={
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg font-semibold nums " +
              (done ? "border-2 border-pine text-pine" : "bg-pine text-porcelain")
            }
            aria-hidden
          >
            {done ? <IconTick className="h-5 w-5" /> : n}
          </span>
          <h2 id={`${id}-title`} className="font-serif text-2xl leading-tight text-ink">
            {title}
          </h2>
        </div>
        <div className="mt-4 space-y-4">{children}</div>
      </section>
    </li>
  );
}

/**
 * Send this year's figures to someone who can check them: the phone's own
 * share sheet, or WhatsApp elsewhere. Only on the visitor's tap.
 */
function SendSummary({ text }: { text: string }) {
  if (typeof navigator.share === "function") {
    return (
      <button type="button" className={QUIET} onClick={() => navigator.share({ title: "My zakat", text }).catch(() => undefined)}>
        Send to family or the imam
      </button>
    );
  }
  return (
    <a className={QUIET} href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer">
      Send to family or the imam
    </a>
  );
}

/** The zakat day: chosen with one tap, then when it next comes round. */
function ZakatDayStep({
  n,
  my,
  save,
  reminders,
}: {
  n: number;
  my: MyZakat;
  save: (next: MyZakat) => void;
  reminders: ReminderLabels;
}) {
  const [editing, setEditing] = useState(false);
  const [month, setMonth] = useState(my.zakatDay?.month ?? 9);
  const [day, setDay] = useState(my.zakatDay?.day ?? 1);
  const today = new Date();
  const choose = (zd: ZakatDay) => {
    save({ ...my, zakatDay: zd });
    setEditing(false);
  };
  const todayHijri = gregorianToHijri(new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())), "umalqura");
  const todayDay: ZakatDay = { month: todayHijri.month, day: Math.min(29, todayHijri.day) };

  if (my.zakatDay && !editing) {
    const zd = my.zakatDay;
    const next = nextZakatDay(zd, today);
    const left = daysUntil(next, today);
    const progress = Math.max(0, Math.min(1, 1 - left / 354));
    function remind() {
      const events = zakatDays(zd, today, 5).map((d) => ({
        day: d.toISOString().slice(0, 10),
        summary: "Zakat day",
        description:
          "Your zakat day from Mizan: update your figures, work out your zakat, and give it. The date follows the Umm al-Qura calendar; check your local moon sighting.",
      }));
      download("zakat-day.ics", daysCalendar({ events, uid: `zakat-day-${zd.month}-${zd.day}` }), "text/calendar;charset=utf-8");
    }
    // Google Calendar's link holds one event, and the zakat day comes about 11
    // days earlier each year, so no yearly repeat can follow it: the next one
    // (a year on if it is today), with a note to come back for the one after.
    function zakatDayEvent(): GoogleEvent {
      return {
        title: "Zakat day",
        day: comingZakatDay(zd, today).toISOString().slice(0, 10),
        details: `Your zakat day from Mizan: update your figures, work out your zakat, and give it. The date follows the Umm al-Qura calendar; check your local moon sighting. It comes about 11 days earlier each year, so after this one, add the next from My zakat: ${window.location.origin}/my#zakat-day`,
      };
    }
    // The same for the Islamic year, whose days also move each year: the next
    // one (the zakat day has its own button), with the rest of the year in its
    // note and a way back here for the next.
    const [comingDay, ...laterDays] = islamicYearEvents(null, today, 1);
    function yearEvent(): GoogleEvent {
      return {
        title: comingDay.summary,
        day: comingDay.day,
        details: [
          comingDay.description,
          "",
          "Next in the Islamic year:",
          ...laterDays.map((e) => `${monthDay(e.day)}: ${e.summary}`),
          "",
          `Come back to My zakat after it to add the next: ${window.location.origin}/my#zakat-day`,
        ].join("\n"),
      };
    }
    return (
      <Step id="zakat-day" n={n} title="Your zakat day" done>
        <div>
          <p className="font-serif text-4xl leading-tight text-pine">
            {zd.day} {HIJRI_MONTHS[zd.month - 1]}
          </p>
          <p className="mt-1 text-base text-ink nums">
            {left === 0 ? "Today." : `${longDate(next)}, in ${left} ${left === 1 ? "day" : "days"}.`}
          </p>
          <div className="mt-3 h-2 overflow-hidden bg-mist" aria-hidden>
            <div className="h-full bg-brass" style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
          <p className="mt-1 text-xs text-sage">How far through the year you are, counted in the Islamic calendar.</p>
        </div>
        {/* On the phone where it can; else the calendar, through Google Calendar's link on Android. */}
        <div className="print:hidden">
          <ReminderButton
            want={{ zakatDay: zd }}
            locale="en"
            labels={reminders}
            calendar={remind}
            google={{
              event: zakatDayEvent,
              icon: <IconYear className="h-5 w-5" />,
              hint: (
                <p className="mt-1.5 text-sm text-sage">
                  Adds your next zakat day. It comes about 11 days earlier each year, so come back after it to add the
                  next one.
                </p>
              ),
            }}
            onText={fmt(reminders.phoneDay, { date: longDate(comingZakatDay(zd, today)) })}
            className="btn-primary w-full gap-3 py-3 text-base"
          >
            <IconYear className="h-5 w-5" />
            Remind me every year
          </ReminderButton>
        </div>
        <div className="flex flex-col items-start print:hidden">
          <button type="button" className={QUIET} onClick={() => setEditing(true)}>
            Change the day
          </button>
          <CalendarButton
            className={QUIET + " text-start"}
            label="Add the Islamic year to my calendar: Ramadan, the Eids, Arafah and more"
            onDownload={() =>
              download(
                "islamic-year.ics",
                daysCalendar({ events: islamicYearEvents(zd, today, 2), uid: "islamic-year", weekBefore: false }),
                "text/calendar;charset=utf-8",
              )
            }
            event={comingDay ? yearEvent : null}
            googleLabel={comingDay ? `Add to Google Calendar: ${comingDay.summary}, ${monthDay(comingDay.day)}` : undefined}
            fileLabel="Or download the whole Islamic year as a calendar file"
          />
        </div>
      </Step>
    );
  }

  const ramadanToday = todayDay.month === RAMADAN_DAY.month && todayDay.day === RAMADAN_DAY.day;
  return (
    <Step id="zakat-day" n={n} title="Choose your zakat day">
      <p className="text-base leading-relaxed text-ink">One day each Islamic year to work out your zakat and give it. Tap one:</p>
      <div className={"grid gap-2 " + (ramadanToday ? "" : "grid-cols-2")}>
        <button type="button" className="btn-primary min-h-[3.75rem] flex-col px-3 text-base" onClick={() => choose(RAMADAN_DAY)}>
          1 Ramadan
          <span className="block text-sm font-normal opacity-90 nums">
            next on {shortDay(nextZakatDay(RAMADAN_DAY, today).toISOString().slice(0, 10))}
          </span>
        </button>
        {ramadanToday ? null : (
          <button type="button" className="btn-ghost min-h-[3.75rem] flex-col px-3 text-base" onClick={() => choose(todayDay)}>
            Today: {todayDay.day} {HIJRI_MONTHS[todayDay.month - 1]}
            <span className="block text-sm font-normal text-sage">the same day each year</span>
          </button>
        )}
      </div>
      <p className="text-sm text-sage">
        Many choose 1 Ramadan. If you do not know when your savings first reached the nisab, any day you keep to is fine.
      </p>
      <details className="group border-t border-mist pt-1">
        <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-3 text-base font-medium text-pine [&::-webkit-details-marker]:hidden">
          Or another day
          <span className="text-xl text-sage transition group-open:rotate-45" aria-hidden>
            +
          </span>
        </summary>
        <div className="mt-2 grid grid-cols-[5.5rem_minmax(0,1fr)] gap-2 sm:grid-cols-[5.5rem_minmax(0,1fr)_auto]">
          <label className="sr-only" htmlFor="zd-day">
            Day
          </label>
          <select id="zd-day" className="field" value={day} onChange={(e) => setDay(Number(e.target.value))}>
            {Array.from({ length: 29 }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                {i + 1}
              </option>
            ))}
          </select>
          <label className="sr-only" htmlFor="zd-month">
            Month
          </label>
          <select id="zd-month" className="field" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
            {HIJRI_MONTHS.map((name, i) => (
              <option key={name} value={i + 1}>
                {name}
              </option>
            ))}
          </select>
          <button type="button" className="btn-ghost col-span-2 min-h-[44px] px-4 sm:col-span-1" onClick={() => choose({ month, day })}>
            Use this day
          </button>
        </div>
        <p className="mt-1.5 text-xs text-sage nums">
          {day} {HIJRI_MONTHS[month - 1]} is next on {longDate(nextZakatDay({ month, day }, today))}.
        </p>
      </details>
    </Step>
  );
}

/**
 * My zakat: one person's zakat year, laid out as the answer is. The zakat in
 * large type, then what to do, numbered: give it, the zakat day, keep it
 * safe. The workings, the plan and the rest are folded away until asked for.
 * Kept in this browser only.
 */
export default function MyZakatHub({
  neighbours = false,
  reminders,
}: {
  neighbours?: boolean;
  reminders: ReminderLabels;
}) {
  const hydrated = useHydrated();
  const [visitorCurrency] = useVisitorCurrency();
  const mine = useMyDraft(visitorCurrency);
  const [my, save] = useStoredState(MY_KEY, parseMy);
  // Every other tool that remembers something, from the one registry.
  const phone = useStoredValues(PHONE_KEYS);
  const [amount, setAmount] = useState("");
  const [to, setTo] = useState("");
  const [when, setWhen] = useState("");
  // "I gave part of it" opens the form for how much.
  const [noting, setNoting] = useState(false);
  const [restored, setRestored] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const signedIn = useSignedIn();
  const [moving, setMoving] = useState(false);

  // A link to one step (#zakat-day, #given) lands on it once the page is drawn.
  useEffect(() => {
    if (!hydrated) return;
    const land = () => {
      const id = window.location.hash.slice(1);
      if (id && id !== "move") document.getElementById(id)?.scrollIntoView({ block: "start" });
    };
    land();
    window.addEventListener("hashchange", land);
    return () => window.removeEventListener("hashchange", land);
  }, [hydrated]);

  if (!hydrated) return <div className="card min-h-[24rem]" aria-busy="true" />;

  const today = new Date();
  const { draft, outcome, started, update } = mine;
  const currency = draft.currency;
  const money = (n: number) => formatMoney(n, currency, INTL);
  const visitorMoney = (n: number) => formatMoney(n, visitorCurrency, INTL);
  const { result, needsPrices } = outcome;
  const figures = started && !needsPrices;
  const given = parseAmount(draft.given, draft.decimal);
  const due = figures ? result.zakatDue : 0;
  const left = Math.max(0, due - given);
  const lastYear = comparedToLastYear(my.history, due, currency);

  const decimal = decimalMarkFor(INTL);
  const phoneCtx = { today, money: visitorMoney, decimal, intl: INTL };
  // Whether this phone keeps anything yet: until it does, there is nothing to
  // save, move or print.
  const keepsAnything =
    Boolean(my.zakatDay) || started || my.payments.length > 0 || my.history.length > 0 || phoneLines(phone, phoneCtx).length > 0;
  const dues = phoneDues(phone, phoneCtx);
  const ramadan = ramadanStatus(new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())));
  const pricesAgeDays = draft.pricesAsOf
    ? Math.floor((today.getTime() - new Date(draft.pricesAsOf).getTime()) / 86_400_000)
    : null;

  // What is left, a share a month until the zakat day, once there is a day.
  const zakatDue = my.zakatDay ? nextZakatDay(my.zakatDay, today) : null;
  const lastPaid = my.payments.reduce((latest, p) => (p.day > latest ? p.day : latest), "");
  const givenThisMonth = lastPaid !== "" && daysUntil(new Date(`${lastPaid}T00:00:00Z`), today) > -28;
  // Zakat whose day has passed is owed now: no plan then.
  const overdue = overdueDays(my, today);
  const plan = zakatDue && left > 0.005 && overdue === null ? monthlyPlan(left, zakatDue, today, givenThisMonth) : [];
  const list = todos(
    {
      zakatDay: my.zakatDay,
      zakat: figures
        ? { due, given, pricesAgeDays, plan: plan.length ? (plan[0].day === isoToday() ? "now" : "later") : undefined }
        : null,
      ...dues,
      ramadanIn: ramadan.inRamadan ? 0 : ramadan.daysUntil,
      signedIn,
      overdueDays: overdue,
    },
    today,
  );
  // The zakat day close, or prices that have moved: said beside the figure.
  const urgent = list.filter((t) => t.key === "soon" || t.key === "prices");
  // Everything else to do (bank interest, fasts, debts…), after the steps.
  const alsoToDo = list.filter((t) => !SAID_ABOVE.has(t.key));

  // The guide asks about everything typed; registered accounts and money in
  // other currencies are changed in the calculator.
  const inGuide = !outcome.lines.some((l) => l.key === "account" || l.key === "foreign");
  const change = inGuide ? (
    // A whole-page visit, not <Link>: the guide reads ?change as it opens.
    // eslint-disable-next-line @next/next/no-html-link-for-pages
    <a href="/guide?change" className={QUIET}>
      Change my answers
    </a>
  ) : (
    <Link href="/calculator" className={QUIET}>
      Change my figures
    </Link>
  );

  function addGiven(e: React.FormEvent) {
    e.preventDefault();
    const n = parseAmount(amount, draft.decimal ?? decimal);
    if (!(n > 0)) return;
    save(addPayment(my, { day: when || isoToday(), amount: n, to: to.trim() }));
    update({ given: draftAmount(given + n, draft.decimal) });
    setAmount("");
    setTo("");
    setWhen("");
  }
  // All of what is left, given today: one tap.
  function gaveAll() {
    save(addPayment(my, { day: isoToday(), amount: left, to: "" }));
    update({ given: draftAmount(given + left, draft.decimal) });
    setNoting(false);
  }
  function removeGiven(id: string) {
    const p = my.payments.find((x) => x.id === id);
    if (!p) return;
    save(removePayment(my, id));
    update({ given: draftAmount(Math.max(0, given - p.amount), draft.decimal) });
  }
  function remindMonthly() {
    const events = plan.map((p) => ({
      day: p.day,
      summary: `Zakat: give or put aside ${money(p.amount)}`,
      description: "This month’s share of your zakat, from your plan in Mizan. When you give it, note it in My zakat.",
    }));
    download("zakat-each-month.ics", daysCalendar({ events, uid: "zakat-month", weekBefore: false }), "text/calendar;charset=utf-8");
  }
  // Google Calendar's link holds one event, so the plan is one monthly repeat
  // from the next share on (one due today is on the screen already, and
  // after it every share falls on the same day of the month). The shares are
  // all the same but the last, so the title gives the monthly amount and the
  // note the last one.
  function monthlyEvent(): GoogleEvent {
    const coming = plan.filter((p) => p.day > isoToday());
    const [first] = coming;
    const last = coming[coming.length - 1];
    const link = `${window.location.origin}/my#given`;
    if (coming.length === 1) {
      return {
        title: `Zakat: give or put aside ${money(first.amount)}`,
        day: first.day,
        details: `This month’s share of your zakat, from your plan in Mizan. When you give it, note it in My zakat: ${link}`,
      };
    }
    const lastShare = last.amount === first.amount ? "" : `, and ${money(last.amount)} the last month`;
    return {
      title: `Zakat: give or put aside ${money(first.amount)} a month`,
      day: first.day,
      repeat: `FREQ=MONTHLY;COUNT=${coming.length}`,
      details: `This month’s share of your zakat, from your plan in Mizan: ${money(first.amount)} a month${lastShare}. When you give it, note it in My zakat: ${link}`,
    };
  }

  const summary = summaryText({
    money,
    hijriYear: hijriYearOf(today),
    zakatDay: my.zakatDay
      ? `${my.zakatDay.day} ${HIJRI_MONTHS[my.zakatDay.month - 1]} (${longDate(nextZakatDay(my.zakatDay, today))})`
      : null,
    isDue: result.isDue,
    zakat: result.zakatDue,
    net: result.netZakatable,
    nisab: result.nisab,
    given,
    lines: outcome.lines.map((l) =>
      l.zakatablePortion === 0 && l.key === "jewellery"
        ? { label: `${l.label} (not counted)`, amount: l.amount }
        : { label: l.label, amount: l.amount * l.zakatablePortion },
    ),
    debts: result.deductibleLiabilities,
    link: `${window.location.origin}/my`,
  });

  function close() {
    save(closeYear(my, { hijriYear: hijriYearOf(today), currency, due, given }, today));
    update({ given: "" });
  }
  function restore(file: File) {
    file.text().then((body) => {
      const data = readBackup(body);
      if (!data) {
        setRestored("That file is not a Mizan copy.");
        return;
      }
      for (const [key, value] of Object.entries(data)) setStoredValue(key, value);
      setRestored("Restored. Everything from your copy is back.");
    });
  }
  // A printed copy shows how it was worked out, folded or not.
  function printIt() {
    document.querySelectorAll<HTMLDetailsElement>("#this-year details").forEach((d) => {
      d.open = true;
    });
    window.print();
  }

  // Ramadan always comes round, kept or not.
  const also = [
    ...phoneLines(phone, phoneCtx),
    {
      key: "ramadan",
      icon: "ramadan",
      title: "Ramadan",
      status: ramadan.inRamadan ? `Day ${ramadan.day} of Ramadan` : `In ${ramadan.daysUntil} days`,
      href: "/ramadan",
    },
  ].map((l) => ({ ...l, Icon: PAGE_ICONS[l.icon] ?? IconQuestion }));

  // The zakat day close, or prices that have moved. The figures are updated
  // where they are kept: the guide (or the calculator, for what the guide
  // does not ask), or the account for someone signed in with none here.
  const note = "block border-s-4 border-brass bg-brass/5 px-4 py-3 text-base font-medium text-ink hover:underline";
  const soonHref = figures ? (inGuide ? "/guide?change" : "/calculator") : signedIn ? "/dashboard" : "/guide";
  const notes = urgent.length ? (
    <ul className="space-y-2 text-start">
      {urgent.map((t) => {
        const href = t.key === "soon" ? soonHref : t.href;
        return (
          <li key={t.key}>
            {href.includes("?change") ? (
              // A whole-page visit: the guide reads ?change as it opens.
              <a href={href} className={note}>
                {t.text} →
              </a>
            ) : (
              <Link href={href} className={note}>
                {t.text} →
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  ) : null;

  const figure = result.isDue ? money(result.zakatDue) : "No zakat due";
  // Gold jewellery worn is never left out unsaid, here as on the answer.
  const worn = figures ? (outcome.lines.find((l) => l.key === "jewellery" && l.amount > 0) ?? null) : null;
  const ifCounted = worn && !draft.jewelleryCounted ? computeDraft({ ...draft, jewelleryCounted: true }).result : null;
  const jewellery = !worn
    ? null
    : draft.jewelleryCounted
      ? `Your gold jewellery (${money(worn.amount)}) is counted here: the Hanafi view.`
      : `Your gold jewellery (${money(worn.amount)}) is not counted here: the Maliki, Shafi‘i and Hanbali view. ${
          ifCounted?.isDue
            ? `Counted, as in the Hanafi view, your zakat would be ${money(ifCounted.zakatDue)}.`
            : "Counted, as in the Hanafi view, no zakat would be due either."
        }`;

  // The answer at the top, as large as the answer screen's.
  const top = figures ? (
    <section id="this-year" className="card scroll-mt-24 p-5 text-center sm:p-6" aria-labelledby="this-year-title">
      <h2 id="this-year-title" className="text-sm font-semibold uppercase tracking-wide text-sage">
        This year’s zakat
      </h2>
      <p
        className={
          "mt-2 font-serif leading-none text-pine nums [overflow-wrap:anywhere] " + (result.isDue ? bigFigure(figure) : "text-4xl")
        }
      >
        {figure}
      </p>
      <p className="mt-3 text-base text-sage nums">
        {result.isDue
          ? `2.5% of ${money(result.netZakatable)}, above the nisab of ${money(result.nisab)}.`
          : `${money(result.netZakatable)} is below the nisab of ${money(result.nisab)}.`}
      </p>
      {lastYear ? (
        <p className="mt-1 text-sm text-sage nums">
          {`Last year (${lastYear.hijriYear} AH): ${money(lastYear.lastDue)}. `}
          {Math.abs(lastYear.change) < 0.5
            ? "About the same this year."
            : `${money(Math.abs(lastYear.change))} ${lastYear.change > 0 ? "more" : "less"} this year: check anything that changed a lot.`}
        </p>
      ) : null}
      {jewellery ? (
        <p className="mt-4 border-s-4 border-brass bg-brass/5 px-4 py-2 text-start text-sm leading-relaxed text-ink nums">{jewellery}</p>
      ) : null}
      {notes ? <div className="mt-4">{notes}</div> : null}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-6 print:hidden">
        {change}
        <SendSummary text={summary} />
      </div>
      <details className="group mt-3 border-t border-mist pt-1 text-start">
        <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-3 text-base font-medium text-ink [&::-webkit-details-marker]:hidden">
          How it was worked out
          <span className="text-xl text-sage transition group-open:rotate-45" aria-hidden>
            +
          </span>
        </summary>
        <div className="mt-2 grid gap-5 sm:grid-cols-[minmax(0,1fr)_11rem] sm:items-center">
          <ul className="space-y-1 text-sm">
            {outcome.lines.map((l) => (
              <li key={l.account ?? l.key} className="flex justify-between gap-3 border-b border-mist/70 pb-1">
                <span className="text-sage">{l.label}</span>
                {l.zakatablePortion === 0 && l.key === "jewellery" ? (
                  <span className="text-end text-sage nums">{money(l.amount)} · not counted</span>
                ) : (
                  <span className="text-ink nums">{money(l.amount * l.zakatablePortion)}</span>
                )}
              </li>
            ))}
            {result.deductibleLiabilities > 0 ? (
              <li className="flex justify-between gap-3 border-b border-mist/70 pb-1">
                <span className="text-sage">Debts due now</span>
                <span className="text-danger nums">−{money(result.deductibleLiabilities)}</span>
              </li>
            ) : null}
          </ul>
          <BalanceScale net={result.netZakatable} nisab={result.nisab} money={money} labels={{ you: "Yours", nisab: "Nisab" }} />
        </div>
        <Link href="/calculator" className={QUIET + " print:hidden"}>
          See every figure in the full calculator →
        </Link>
      </details>
    </section>
  ) : signedIn && !started ? (
    <section id="this-year" className="card scroll-mt-24 p-5 text-center sm:p-6" aria-labelledby="this-year-title">
      <h2 id="this-year-title" className="text-sm font-semibold uppercase tracking-wide text-sage">
        This year’s zakat
      </h2>
      <p className="mt-2 text-base leading-relaxed text-ink">
        Your account keeps this year’s zakat, worked out from everything you have put in it, and what you have given.
      </p>
      {notes ? <div className="mt-4">{notes}</div> : null}
      <div className="mt-4 flex flex-wrap justify-center gap-3 print:hidden">
        <Link href="/dashboard" className="btn-primary px-5 py-3 text-base">
          Open my account
        </Link>
        <Link href="/giving?type=zakat" className="btn-ghost px-5 py-3 text-base">
          Note zakat I gave
        </Link>
      </div>
    </section>
  ) : (
    notes
  );

  // What to do, numbered, the way the answer ends.
  let n = 0;
  const steps: React.ReactNode[] = [];
  if (!figures && !(signedIn && !started)) {
    steps.push(
      <Step key="work" id="work" n={++n} title="Work out your zakat">
        <p className="text-base leading-relaxed text-ink">
          {started ? "Today’s gold and silver prices are needed to finish." : "A few minutes, one question at a time."}
        </p>
        <Link href={started ? "/calculator" : "/guide"} className="btn-primary w-full py-3 text-base">
          {started ? "Finish it" : "Work it out, step by step"}
        </Link>
      </Step>,
    );
  }
  if (due > 0) {
    const allGiven = left <= 0.005;
    steps.push(
      <Step key="given" id="given" n={++n} title="Give it" done={allGiven}>
        <div>
          <div className="h-3 overflow-hidden bg-mist" aria-hidden>
            <div className="h-full bg-pine transition-all" style={{ width: `${Math.min(100, Math.round((given / due) * 100))}%` }} />
          </div>
          <p className="mt-2 text-base font-medium text-ink nums" aria-live="polite">
            {money(given)} of {money(due)} · {allGiven ? "all given" : `${money(left)} left`}
          </p>
        </div>

        {!allGiven && overdue !== null && overdue > 0 ? (
          <p className="border-s-4 border-brass bg-brass/5 px-4 py-3 text-base text-ink">
            Your zakat day was {overdue} {overdue === 1 ? "day" : "days"} ago, so what is left is owed now. Give it as soon
            as you can.
          </p>
        ) : null}

        {allGiven ? null : (
          <>
            {/* Given already: one tap. Given some: the form for how much. */}
            <div className="grid gap-2 sm:grid-cols-2 print:hidden">
              <button type="button" className="btn-primary min-h-[52px] gap-2 px-4 text-base nums" onClick={gaveAll}>
                <IconCheckCircle className="h-5 w-5" />
                {given > 0.005 ? `I gave the ${money(left)} left` : `I gave all ${money(left)}`}
              </button>
              <button
                type="button"
                className="btn-ghost min-h-[52px] px-4 text-base"
                aria-expanded={noting}
                onClick={() => setNoting((v) => !v)}
              >
                I gave part of it
              </button>
            </div>
            {noting ? (
              <form className="grid gap-3 border border-mist bg-paper p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] print:hidden" onSubmit={addGiven}>
                <MoneyInput id="my-amount" label="I gave" currency={currency} value={amount} onChange={setAmount} intl={INTL} decimal={draft.decimal ?? decimal} />
                <div>
                  <label className="label mb-1.5" htmlFor="my-to">
                    To (optional)
                  </label>
                  <input
                    id="my-to"
                    list="my-to-list"
                    className="field"
                    autoComplete="off"
                    placeholder="A relative, the mosque…"
                    value={to}
                    maxLength={60}
                    onChange={(e) => setTo(e.target.value)}
                  />
                  <datalist id="my-to-list">
                    <option value="A relative in need" />
                    <option value="A neighbour" />
                    <option value="The mosque’s zakat fund" />
                    <option value="A charity" />
                  </datalist>
                </div>
                <div>
                  <label className="label mb-1.5" htmlFor="my-when">
                    On
                  </label>
                  <input id="my-when" type="date" className="field" value={when || isoToday()} max={isoToday()} onChange={(e) => setWhen(e.target.value)} />
                </div>
                <div className="flex items-end">
                  <button type="submit" className="btn-primary min-h-[48px] w-full px-5 text-base">
                    Add to what I have given
                  </button>
                </div>
              </form>
            ) : null}
            <ul className="print:hidden">
              <li>
                <Link href="/who-can-receive" className={QUIET + " gap-2"}>
                  <IconHeart className="h-5 w-5" />
                  Who can receive zakat? →
                </Link>
              </li>
              <li>
                <Link href="/give" className={QUIET}>
                  Where to give it →
                </Link>
              </li>
              {neighbours ? (
                <li>
                  <Link href="/neighbours?zakat=1" className={QUIET}>
                    Give it to a family near you, checked by a mosque →
                  </Link>
                </li>
              ) : null}
            </ul>
            {plan.length ? (
              // A share a month, offered folded: the amount says enough.
              <details className="group border border-brass/50 bg-brass/5 px-4 print:hidden">
                <summary
                  id="plan-title"
                  className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-3 text-base font-medium text-ink nums [&::-webkit-details-marker]:hidden"
                >
                  Too much at once? {money(plan[0].amount)} a month
                  <span className="text-xl text-sage transition group-open:rotate-45" aria-hidden>
                    +
                  </span>
                </summary>
                <section className="pb-4" aria-labelledby="plan-title">
                  <p className="text-sm text-sage">Give it, or put it aside, a little each month, and it is all done by your zakat day.</p>
                  <ol className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {plan.map((p) => (
                      <li key={p.day} className="border border-mist bg-surface px-2 py-2 text-center">
                        <span className="block text-xs text-sage">{p.day === isoToday() ? "Today" : monthDay(p.day)}</span>
                        <span className="block text-sm font-medium text-ink nums">{money(p.amount)}</span>
                      </li>
                    ))}
                  </ol>
                  <CalendarButton
                    className="btn-ghost mt-3 px-4"
                    label="Remind me each month"
                    onDownload={remindMonthly}
                    event={monthlyEvent}
                    googleLabel="Add each month to Google Calendar"
                  />
                </section>
              </details>
            ) : !my.zakatDay ? (
              <p className="text-sm text-sage">
                <Link href="#zakat-day" className="font-medium text-pine hover:underline">
                  Choose your zakat day
                </Link>{" "}
                and what is left can be spread over the months before it.
              </p>
            ) : null}
          </>
        )}

        {my.payments.length ? (
          <ul className="divide-y divide-mist border-y border-mist">
            {[...my.payments].reverse().map((p) => (
              <li key={p.id} className="flex items-center gap-3 py-2">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-ink nums">{money(p.amount)}</span>
                  <span className="block text-xs text-sage">
                    {shortDay(p.day)}
                    {p.to ? ` · ${p.to}` : ""}
                  </span>
                </span>
                <button
                  type="button"
                  className="flex h-10 w-10 items-center justify-center text-xl text-sage hover:text-ink print:hidden"
                  aria-label={`Remove ${money(p.amount)} given on ${shortDay(p.day)}`}
                  onClick={() => removeGiven(p.id)}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        {allGiven ? (
          <div className="border-2 border-pine/40 bg-pine/5 p-4 text-center">
            <p lang="ar" dir="rtl" className="quran text-2xl text-pine">
              رَبَّنَا تَقَبَّلْ مِنَّا ۖ إِنَّكَ أَنتَ السَّمِيعُ الْعَلِيمُ
            </p>
            <p className="mt-1 text-sm text-sage">“Our Lord, accept this from us. You are the All-Hearing, the All-Knowing.” (Quran 2:127)</p>
            <button type="button" className="btn-primary mt-4 px-5 py-3 text-base print:hidden" onClick={close}>
              Close this year and keep a record
            </button>
          </div>
        ) : null}
      </Step>,
    );
  }
  steps.push(<ZakatDayStep key="day" n={++n} my={my} save={save} reminders={reminders} />);
  // Nothing to keep safe until something is kept.
  if (keepsAnything) {
    steps.push(
      <Step key="keep" id="keep" n={++n} title="Keep it safe" className="print:hidden">
        <p className="text-base leading-relaxed text-ink">
          All of this stays on this phone, and nowhere else. Clearing the browser deletes it.
        </p>
        <button
          type="button"
          className="btn-ghost w-full py-3 text-base"
          onClick={() => download(`mizan-${isoToday()}.json`, backupFile(readStoredValue, new Date()), "application/json")}
        >
          Save a copy as a file
        </button>
        <div className="flex flex-wrap gap-x-5">
          <button type="button" className={QUIET} onClick={() => fileInput.current?.click()}>
            Restore a copy
          </button>
          <button type="button" className={QUIET} onClick={printIt}>
            Print
          </button>
        </div>
        {restored ? (
          <p className="text-sm font-medium text-pine" role="status">
            {restored}
          </p>
        ) : null}
        <MovePhone />
        {signedIn ? null : (
          <p className="border-t border-mist pt-4 text-sm text-sage">
            Want it on every device?{" "}
            <Link href={started ? "/register?from=calculator" : "/register"} className="font-medium text-pine hover:underline">
              Open a free account
            </Link>{" "}
            and your figures, zakat day and payments come with you.
          </p>
        )}
      </Step>,
    );
  }

  return (
    <div className="space-y-6">
      {/* Arriving from the old phone's code or picture. */}
      {/* The Menu's "Move to a new phone" lands here: on a phone with nothing
          kept yet, that means bringing it over, so the code form opens. */}
      <MoveFromLink asked={moving || (!keepsAnything && window.location.hash === "#move")} />

      {top}

      <ol className="space-y-4">{steps}</ol>

      {/* Someone new here may have it all on another phone already. */}
      {!moving && !keepsAnything ? (
        <div className="text-base text-sage print:hidden">
          <p>Used Mizan on another phone?</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className="btn-ghost" onClick={() => setMoving(true)}>
              Bring everything over with a code
            </button>
            <button type="button" className="btn-ghost" onClick={() => fileInput.current?.click()}>
              Restore a saved copy
            </button>
          </div>
        </div>
      ) : null}
      {restored && !keepsAnything ? (
        <p className="text-sm font-medium text-danger" role="alert">
          {restored}
        </p>
      ) : null}

      {alsoToDo.length ? (
        <section className="print:hidden" aria-labelledby="todo-title">
          <h2 id="todo-title" className="font-serif text-2xl text-ink">
            Also to do
          </h2>
          <ul className="mt-3 space-y-2">
            {alsoToDo.map((t) => (
              <li key={t.key}>
                <Link
                  href={t.href}
                  className="group flex items-center gap-3 border border-mist border-s-4 border-s-brass bg-surface px-4 py-3 transition hover:border-pine"
                >
                  <span className="flex-1 text-base font-medium text-ink">{t.text}</span>
                  <span className="text-pine transition group-hover:translate-x-0.5" aria-hidden>
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {my.history.length ? (
        <Card id="record" title="Your record">
          <ul className="mt-3 divide-y divide-mist border-y border-mist">
            {[...my.history].reverse().map((h) => (
              <li key={h.hijriYear} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span className="font-medium text-ink nums">{h.hijriYear} AH</span>
                <span className="text-sage nums">
                  {formatMoney(h.given, h.currency, INTL)} given of {formatMoney(h.due, h.currency, INTL)}
                </span>
                {h.given >= h.due ? <IconCheckCircle className="h-5 w-5 text-pine" /> : <span className="w-5" />}
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <section aria-labelledby="also-title">
        <h2 id="also-title" className="font-serif text-2xl text-ink">
          Everything else
        </h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {also.map(({ key, Icon, title, status, href }) => (
            <li key={key}>
              <Link href={href} className="card group flex h-full items-center gap-3 px-4 py-3 transition hover:border-pine">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-pine/30 bg-pine/5 text-pine" aria-hidden>
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-medium text-ink">{title}</span>
                  <span className="block text-sm text-sage nums">{status}</span>
                </span>
                <span className="text-pine transition group-hover:translate-x-0.5" aria-hidden>
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Once there is a day to come back for, keep the way back one tap away. */}
      {my.zakatDay ? (
        <InstallHint pitch="Keep My zakat one tap away: your zakat day, what is left, and what to do next open from your home screen like an app. No app store, and it works without the internet." />
      ) : null}

      {/* The one way in for a copy, whether or not anything is kept yet. */}
      <input
        ref={fileInput}
        type="file"
        accept="application/json,.json"
        className="hidden"
        aria-label="Choose a Mizan copy to restore"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) restore(file);
          e.target.value = "";
        }}
      />
    </div>
  );
}
