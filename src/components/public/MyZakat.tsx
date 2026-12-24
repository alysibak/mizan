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
import { BalanceScale } from "@/components/public/BalanceScale";
import { MoneyInput } from "@/components/ZakatCalculator";
import type { MyWords } from "@/components/public/my-words";
import { computeDraft, decimalMarkFor, parseAmount, type CalcLine } from "@/lib/calculator";
import { setErrorWords } from "@/lib/client-fetch";
import { readStoredValue, setStoredValue, useHydrated, useStoredState, useStoredValues } from "@/lib/client-store";
import { gregorianToHijri, ramadanStatus } from "@/lib/hijri";
import { daysCalendar } from "@/lib/ics";
import type { GoogleEvent } from "@/lib/google-calendar";
import { formatMoney } from "@/lib/money";
import {
  MY_KEY,
  backupFile,
  comingZakatDay,
  daysUntil,
  monthlyPlan,
  nextZakatDay,
  parseMy,
  readBackup,
  summaryText,
  todos,
  zakatDays,
  type MyZakat,
  type ZakatDay,
  comparedToLastYear,
  islamicYearEvents,
} from "@/lib/my-zakat";
import { PHONE_KEYS, phoneDues, phoneLines } from "@/lib/phone-features";
import {
  closeThisYear,
  dropPayment,
  notePayment,
  recordLeft,
  reopenYear,
  settleYear,
  yearNow,
  type Kept,
} from "@/lib/zakat-year";
import ReminderButton from "@/components/ReminderButton";
import ZakatDayTiles, { type ZakatDayTile } from "@/components/ZakatDayTiles";
import { LOCALE_INFO, daysText, fmt, isLocalizedPath, localePath, type Locale } from "@/i18n/config";

/** Dates in the page's language. */
function datesIn(intl: string) {
  return {
    longDate: (d: Date) =>
      d.toLocaleDateString(intl, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }),
    shortDay: (day: string) =>
      new Date(`${day}T12:00:00Z`).toLocaleDateString(intl, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }),
    monthDay: (day: string) =>
      new Date(`${day}T12:00:00Z`).toLocaleDateString(intl, { day: "numeric", month: "short", timeZone: "UTC" }),
  };
}

/** The account's pages, which open in the language the phone last chose. */
const ACCOUNT = ["/dashboard", "/giving", "/register", "/login", "/settings"];

/**
 * Links from My zakat in the page's language: to the page in that language
 * where there is one, and otherwise to the English page, said to be English.
 */
function linksIn(locale: Locale, inEnglish: string) {
  const pathOf = (target: string) => target.split(/[?#]/)[0];
  return {
    href(target: string): string {
      const path = pathOf(target);
      if (locale === "en" || !path || !isLocalizedPath(path)) return target;
      return localePath(locale, path) + target.slice(path.length);
    },
    suffix(target: string): string {
      const path = pathOf(target);
      return locale === "en" || !path || isLocalizedPath(path) || ACCOUNT.includes(path) ? "" : inEnglish;
    },
  };
}

/** "→", pointing the way the page reads. */
function Arrow() {
  return (
    <span aria-hidden className="inline-block rtl:-scale-x-100">
      →
    </span>
  );
}

/** A sentence with a link set into it where "{link}" stands. */
function withLink(template: string, link: React.ReactNode): React.ReactNode {
  const [before, after = ""] = template.split("{link}");
  return (
    <>
      {before}
      {link}
      {after}
    </>
  );
}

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
function SendSummary({ text, title, label }: { text: string; title: string; label: string }) {
  if (typeof navigator.share === "function") {
    return (
      <button type="button" className={QUIET} onClick={() => navigator.share({ title, text }).catch(() => undefined)}>
        {label}
      </button>
    );
  }
  return (
    <a className={QUIET} href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer">
      {label}
    </a>
  );
}

/** The zakat day: chosen with one tap, then when it next comes round. */
function ZakatDayStep({
  n,
  my,
  save,
  w,
  locale,
}: {
  n: number;
  my: MyZakat;
  save: (next: MyZakat) => void;
  w: MyWords;
  locale: Locale;
}) {
  const intl = LOCALE_INFO[locale].intl;
  const { longDate, shortDay, monthDay } = datesIn(intl);
  const named = (zd: ZakatDay) => fmt(w.dayMonth, { day: zd.day, month: w.months[zd.month - 1] });
  const backHere = () => `${window.location.origin}${localePath(locale, "/my")}#zakat-day`;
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
        summary: w.islamicYear.zakatDay.summary,
        description: w.day.event.note,
      }));
      download(
        "zakat-day.ics",
        daysCalendar({ events, uid: `zakat-day-${zd.month}-${zd.day}`, weekWords: w.day.event.week }),
        "text/calendar;charset=utf-8",
      );
    }
    // Google Calendar's link holds one event, and the zakat day comes about 11
    // days earlier each year, so no yearly repeat can follow it: the next one
    // (a year on if it is today), with a note to come back for the one after.
    function zakatDayEvent(): GoogleEvent {
      return {
        title: w.islamicYear.zakatDay.summary,
        day: comingZakatDay(zd, today).toISOString().slice(0, 10),
        details: `${w.day.event.note} ${fmt(w.day.event.next, { link: backHere() })}`,
      };
    }
    // The same for the Islamic year, whose days also move each year: the next
    // one (the zakat day has its own button), with the rest of the year in its
    // note and a way back here for the next.
    const [comingDay, ...laterDays] = islamicYearEvents(null, today, 1, w.islamicYear);
    function yearEvent(): GoogleEvent {
      return {
        title: comingDay.summary,
        day: comingDay.day,
        details: [
          comingDay.description,
          "",
          w.day.event.yearNext,
          ...laterDays.map((e) => `${monthDay(e.day)}: ${e.summary}`),
          "",
          fmt(w.day.event.yearBack, { link: backHere() }),
        ].join("\n"),
      };
    }
    return (
      <Step id="zakat-day" n={n} title={w.day.title} done>
        <div>
          <p className="font-serif text-4xl leading-tight text-pine">{named(zd)}</p>
          <p className="mt-1 text-base text-ink nums">
            {left === 0 ? w.day.today : fmt(w.day.inDays, { date: longDate(next), days: daysText(left, intl) })}
          </p>
          <div className="mt-3 h-2 overflow-hidden bg-mist" aria-hidden>
            <div className="h-full bg-brass" style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
          <p className="mt-1 text-xs text-sage">{w.day.progress}</p>
        </div>
        {/* On the phone where it can; else the calendar, through Google Calendar's link on Android. */}
        <div className="print:hidden">
          <ReminderButton
            want={{ zakatDay: zd }}
            locale={locale}
            labels={w.reminders}
            calendar={remind}
            google={{
              event: zakatDayEvent,
              icon: <IconYear className="h-5 w-5" />,
              hint: <p className="mt-1.5 text-sm text-sage">{w.day.googleHint}</p>,
            }}
            onText={fmt(w.reminders.phoneDay, { date: longDate(comingZakatDay(zd, today)) })}
            className="btn-primary w-full gap-3 py-3 text-base"
          >
            <IconYear className="h-5 w-5" />
            {w.day.remind}
          </ReminderButton>
        </div>
        <div className="flex flex-col items-start print:hidden">
          <button type="button" className={QUIET} onClick={() => setEditing(true)}>
            {w.day.change}
          </button>
          <CalendarButton
            className={QUIET + " text-start"}
            label={w.day.yearCalendar}
            onDownload={() =>
              download(
                "islamic-year.ics",
                daysCalendar({ events: islamicYearEvents(zd, today, 2, w.islamicYear), uid: "islamic-year", weekBefore: false }),
                "text/calendar;charset=utf-8",
              )
            }
            event={comingDay ? yearEvent : null}
            googleLabel={comingDay ? fmt(w.day.yearGoogle, { name: comingDay.summary, date: monthDay(comingDay.day) }) : undefined}
            fileLabel={w.day.yearFile}
          />
        </div>
      </Step>
    );
  }

  const same = (a: ZakatDay, b: ZakatDay) => a.month === b.month && a.day === b.day;
  const nextOn = (zd: ZakatDay) =>
    fmt(w.day.nextOn, { date: shortDay(nextZakatDay(zd, today).toISOString().slice(0, 10)) });
  const kept = my.zakatDay;
  const pick = (key: string, zd: ZakatDay, label: string, detail: string): ZakatDayTile => ({
    key,
    label,
    detail,
    on: kept ? same(kept, zd) : false,
    onPick: () => choose(zd),
  });
  // The same tiles as the guide's answer and account setup: today, then
  // 1 Ramadan; when changing it, the day kept before stays a choice.
  const days = [
    ...(kept && !same(kept, todayDay) && !same(kept, RAMADAN_DAY) ? [pick("kept", kept, named(kept), nextOn(kept))] : []),
    ...(same(todayDay, RAMADAN_DAY) ? [] : [pick("today", todayDay, fmt(w.day.todayIs, { day: named(todayDay) }), w.day.same)]),
    pick("ramadan", RAMADAN_DAY, named(RAMADAN_DAY), nextOn(RAMADAN_DAY)),
  ];
  return (
    <Step id="zakat-day" n={n} title={w.day.choose}>
      <p className="text-base leading-relaxed text-ink">{w.day.body}</p>
      <ZakatDayTiles label={w.day.choose} days={days} />
      <p className="text-sm text-sage">{w.day.note}</p>
      <details className="group border-t border-mist pt-1">
        <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-3 text-base font-medium text-pine [&::-webkit-details-marker]:hidden">
          {w.day.other}
          <span className="text-xl text-sage transition group-open:rotate-45" aria-hidden>
            +
          </span>
        </summary>
        <div className="mt-2 grid grid-cols-[5.5rem_minmax(0,1fr)] gap-2 sm:grid-cols-[5.5rem_minmax(0,1fr)_auto]">
          <label className="sr-only" htmlFor="zd-day">
            {w.day.dayLabel}
          </label>
          <select id="zd-day" className="field" value={day} onChange={(e) => setDay(Number(e.target.value))}>
            {Array.from({ length: 29 }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                {i + 1}
              </option>
            ))}
          </select>
          <label className="sr-only" htmlFor="zd-month">
            {w.day.monthLabel}
          </label>
          <select id="zd-month" className="field" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
            {w.months.map((name, i) => (
              <option key={i} value={i + 1}>
                {name}
              </option>
            ))}
          </select>
          <button type="button" className="btn-ghost col-span-2 min-h-[44px] px-4 sm:col-span-1" onClick={() => choose({ month, day })}>
            {w.day.use}
          </button>
        </div>
        <p className="mt-1.5 text-xs text-sage nums">
          {fmt(w.day.otherNext, { day: named({ month, day }), date: longDate(nextZakatDay({ month, day }, today)) })}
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
  locale = "en",
  w,
}: {
  neighbours?: boolean;
  locale?: Locale;
  w: MyWords;
}) {
  const hydrated = useHydrated();
  const [visitorCurrency] = useVisitorCurrency();
  const mine = useMyDraft(visitorCurrency, LOCALE_INFO[locale].intl);
  const [stored, saveMy] = useStoredState(MY_KEY, parseMy);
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

  // The server's few English messages here (moving phones), in the page's language.
  useEffect(() => {
    if (locale === "en") return;
    setErrorWords({ exact: w.move.errors, tooMany: w.move.tooMany });
    return () => setErrorWords(null);
  }, [locale, w]);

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
  const intl = LOCALE_INFO[locale].intl;
  const { longDate, shortDay, monthDay } = datesIn(intl);
  const { href: linkTo, suffix } = linksIn(locale, w.inEnglish);
  const named = (zd: ZakatDay) => fmt(w.dayMonth, { day: zd.day, month: w.months[zd.month - 1] });
  const myLink = () => `${window.location.origin}${localePath(locale, "/my")}`;
  const { draft, outcome, started, ratesMissing, update } = mine;
  const currency = draft.currency;
  const money = (n: number) => formatMoney(n, currency, intl);
  const visitorMoney = (n: number) => formatMoney(n, visitorCurrency, intl);
  // The calculator's names for what was counted. A registered account is named
  // as its line in the calculator is; in English the other lines keep their own.
  const lineLabel = (l: CalcLine) =>
    l.account
      ? (w.accounts[l.account] ?? l.label)
      : locale === "en"
        ? l.label
        : l.key === "foreign" && l.currency
          ? fmt(w.top.inCurrency, { currency: l.currency })
          : (w.fields[l.key] ?? l.label);
  const { result, needsPrices } = outcome;
  const figures = started && !needsPrices;
  // Where they are in their zakat year: what counts as given for it, and
  // whether it is closed. What is kept here and the total given beside the
  // figures change together.
  const now = yearNow(stored, draft, figures ? result.zakatDue : 0, today);
  const { my, year } = now;
  const { closed } = year;
  const keep = (next: Kept) => {
    saveMy(next.my);
    update(next.giving);
  };
  const save = (next: MyZakat) => {
    saveMy(next);
    if (now.tidied) update(now.giving);
  };
  const due = figures ? year.due : 0;
  const given = year.given;
  const left = closed ? 0 : Math.max(0, due - given);
  const lastYear = comparedToLastYear(
    my.history.filter((h) => h.hijriYear !== year.hijriYear),
    due,
    currency,
  );

  const phoneCtx = { today, money: visitorMoney, decimal: decimalMarkFor(intl), intl };
  const kept = phoneLines(phone, phoneCtx, w.lines);
  // Whether this phone keeps anything yet: until it does, there is nothing to
  // save, move or print.
  const keepsAnything = Boolean(my.zakatDay) || started || my.payments.length > 0 || my.history.length > 0 || kept.length > 0;
  const dues = phoneDues(phone, phoneCtx);
  const ramadan = ramadanStatus(new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())));
  const pricesAgeDays = draft.pricesAsOf
    ? Math.floor((today.getTime() - new Date(draft.pricesAsOf).getTime()) / 86_400_000)
    : null;

  // What is left, a share a month until the zakat day, once there is a day;
  // after a year is closed, the next one's.
  const coming = my.zakatDay ? comingZakatDay(my.zakatDay, today) : null;
  const lastPaid = my.payments.reduce((latest, p) => (p.day > latest ? p.day : latest), "");
  const givenThisMonth = lastPaid !== "" && daysUntil(new Date(`${lastPaid}T00:00:00Z`), today) > -28;
  // Zakat whose day has passed is owed now: no plan then.
  const overdue = closed ? null : year.since;
  const toSpread = closed && figures ? result.zakatDue : left;
  const plan = coming && toSpread > 0.005 && overdue === null ? monthlyPlan(toSpread, coming, today, givenThisMonth) : [];
  const list = todos(
    {
      zakatDay: my.zakatDay,
      zakat: figures
        ? {
            due,
            given: closed ? due : given,
            pricesAgeDays,
            plan: plan.length ? (plan[0].day === isoToday() ? "now" : "later") : undefined,
            closed: closed !== null,
          }
        : null,
      ...dues,
      ramadanIn: ramadan.inRamadan ? 0 : ramadan.daysUntil,
      signedIn,
      overdueDays: overdue,
    },
    today,
    w.todo,
    intl,
  );
  // The zakat day close, or prices that have moved: said beside the figure.
  const urgent = list.filter((t) => t.key === "soon" || t.key === "prices");
  // Everything else to do (a past year's rest, bank interest, fasts, debts…), after the steps.
  const alsoToDo = [
    ...my.history
      .filter((h) => recordLeft(h) > 0)
      .map((h) => ({
        key: `year-${h.hijriYear}`,
        text: `${fmt(w.year, { year: h.hijriYear })} · ${fmt(w.give.left, { amount: formatMoney(recordLeft(h), h.currency, intl) })}`,
        href: "#record",
      })),
    ...list.filter((t) => !SAID_ABOVE.has(t.key)),
  ];

  // The guide asks about everything typed; registered accounts and money in
  // other currencies are changed in the calculator.
  const inGuide = !draft.foreign?.length && !outcome.lines.some((l) => l.key === "account");
  const change = inGuide ? (
    // A whole-page visit, not <Link>: the guide reads ?change as it opens.
    <a href={linkTo("/guide?change")} className={QUIET}>
      {w.change}
    </a>
  ) : (
    <Link href={linkTo("/calculator")} className={QUIET}>
      {w.top.changeFigures}
    </Link>
  );

  function addGiven(e: React.FormEvent) {
    e.preventDefault();
    const n = parseAmount(amount, draft.decimal);
    if (!(n > 0)) return;
    keep(notePayment(now, draft, { day: when || isoToday(), amount: n, to: to.trim() }, today));
    setAmount("");
    setTo("");
    setWhen("");
  }
  // All of what is left, given today: one tap.
  function gaveAll() {
    keep(notePayment(now, draft, { day: isoToday(), amount: left, to: "" }, today));
    setNoting(false);
  }
  function remindMonthly() {
    const events = plan.map((p) => ({
      day: p.day,
      summary: fmt(w.give.event.title, { amount: money(p.amount) }),
      description: w.give.event.note,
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
    const link = `${myLink()}#given`;
    if (coming.length === 1) {
      return {
        title: fmt(w.give.event.title, { amount: money(first.amount) }),
        day: first.day,
        details: fmt(w.give.event.noteLink, { link }),
      };
    }
    return {
      title: fmt(w.give.event.titleEach, { amount: money(first.amount) }),
      day: first.day,
      repeat: `FREQ=MONTHLY;COUNT=${coming.length}`,
      details:
        last.amount === first.amount
          ? fmt(w.give.event.noteEach, { amount: money(first.amount), link })
          : fmt(w.give.event.noteLast, { amount: money(first.amount), last: money(last.amount), link }),
    };
  }

  const summary = summaryText({
    money,
    hijriYear: year.hijriYear,
    zakatDay: my.zakatDay ? `${named(my.zakatDay)} (${longDate(nextZakatDay(my.zakatDay, today))})` : null,
    isDue: due > 0,
    zakat: due,
    net: result.netZakatable,
    nisab: result.nisab,
    given,
    lines: outcome.lines.map((l) =>
      l.zakatablePortion === 0 && l.key === "jewellery"
        ? { label: fmt(w.top.notCountedLine, { label: lineLabel(l) }), amount: l.amount }
        : { label: lineLabel(l), amount: l.amount * l.zakatablePortion },
    ),
    debts: result.deductibleLiabilities,
    link: myLink(),
    words: w.summary,
  });

  function restore(file: File) {
    file.text().then((body) => {
      const data = readBackup(body);
      if (!data) {
        setRestored(w.keep.notACopy);
        return;
      }
      for (const [key, value] of Object.entries(data)) setStoredValue(key, value);
      setRestored(w.keep.restored);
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
    ...kept,
    {
      key: "ramadan",
      icon: "ramadan",
      title: w.ramadan.title,
      status: ramadan.inRamadan
        ? fmt(w.ramadan.day, { day: ramadan.day ?? "" })
        : fmt(w.ramadan.in, { days: daysText(ramadan.daysUntil, intl) }),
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
        const said = (
          <>
            {t.text}
            {suffix(href)} <Arrow />
          </>
        );
        return (
          <li key={t.key}>
            {href.includes("?change") ? (
              // A whole-page visit: the guide reads ?change as it opens.
              <a href={linkTo(href)} className={note}>
                {said}
              </a>
            ) : (
              <Link href={linkTo(href)} className={note}>
                {said}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  ) : null;

  const figure = due > 0 ? money(due) : w.noneDue;
  // Gold jewellery worn is never left out unsaid, here as on the answer.
  const worn = figures ? (outcome.lines.find((l) => l.key === "jewellery" && l.amount > 0) ?? null) : null;
  const ifCounted = worn && !draft.jewelleryCounted ? computeDraft({ ...draft, jewelleryCounted: true }).result : null;
  const jewellery = !worn
    ? null
    : draft.jewelleryCounted
      ? fmt(w.jewellery.in, { amount: money(worn.amount) })
      : `${fmt(w.jewellery.out, { amount: money(worn.amount) })} ${
          ifCounted?.isDue ? fmt(w.jewellery.ifCounted, { zakat: money(ifCounted.zakatDue) }) : w.jewellery.ifNone
        }`;

  // The answer at the top, as large as the answer screen's.
  const top = figures ? (
    <section id="this-year" className="card scroll-mt-24 p-5 text-center sm:p-6" aria-labelledby="this-year-title">
      <h2 id="this-year-title" className="text-sm font-semibold uppercase tracking-wide text-sage">
        {w.top.title}
      </h2>
      <p
        className={
          "mt-2 font-serif leading-none text-pine nums [overflow-wrap:anywhere] " + (due > 0 ? bigFigure(figure) : "text-4xl")
        }
      >
        {figure}
      </p>
      {/* Prices may have moved since it was all given; the figure then is not today's. */}
      {Math.abs(due - result.zakatDue) < 0.5 ? (
        <p className="mt-3 text-base text-sage nums">
          {fmt(result.isDue ? w.top.due : w.top.below, { net: money(result.netZakatable), nisab: money(result.nisab) })}
        </p>
      ) : null}
      {lastYear ? (
        <p className="mt-1 text-sm text-sage nums">
          {fmt(w.top.lastYear, { year: fmt(w.year, { year: lastYear.hijriYear }), amount: money(lastYear.lastDue) })}{" "}
          {Math.abs(lastYear.change) < 0.5
            ? w.top.same
            : fmt(lastYear.change > 0 ? w.top.more : w.top.less, { amount: money(Math.abs(lastYear.change)) })}
        </p>
      ) : null}
      {jewellery ? (
        <p className="mt-4 border-s-4 border-brass bg-brass/5 px-4 py-2 text-start text-sm leading-relaxed text-ink nums">{jewellery}</p>
      ) : null}
      {ratesMissing ? (
        <p className="mt-4 border-s-4 border-brass bg-brass/5 px-4 py-2 text-start text-sm leading-relaxed text-ink">
          {w.fields.foreign}: {w.rateMissing}
        </p>
      ) : null}
      {notes ? <div className="mt-4">{notes}</div> : null}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-6 print:hidden">
        {change}
        <SendSummary text={summary} title={w.eyebrow} label={w.top.send} />
      </div>
      <details className="group mt-3 border-t border-mist pt-1 text-start">
        <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-3 text-base font-medium text-ink [&::-webkit-details-marker]:hidden">
          {w.top.workings}
          <span className="text-xl text-sage transition group-open:rotate-45" aria-hidden>
            +
          </span>
        </summary>
        <div className="mt-2 grid gap-5 sm:grid-cols-[minmax(0,1fr)_11rem] sm:items-center">
          <ul className="space-y-1 text-sm">
            {outcome.lines.map((l, i) => (
              <li key={`${l.account ?? l.key}-${i}`} className="flex justify-between gap-3 border-b border-mist/70 pb-1">
                <span className="text-sage">{lineLabel(l)}</span>
                {l.zakatablePortion === 0 && l.key === "jewellery" ? (
                  <span className="text-end text-sage nums">{fmt(w.top.notCounted, { amount: money(l.amount) })}</span>
                ) : (
                  <span className="text-ink nums">{money(l.amount * l.zakatablePortion)}</span>
                )}
              </li>
            ))}
            {result.deductibleLiabilities > 0 ? (
              <li className="flex justify-between gap-3 border-b border-mist/70 pb-1">
                <span className="text-sage">{w.debts}</span>
                <span className="text-danger nums">−{money(result.deductibleLiabilities)}</span>
              </li>
            ) : null}
          </ul>
          <BalanceScale net={result.netZakatable} nisab={result.nisab} money={money} labels={{ you: w.top.yours, nisab: w.top.nisab }} />
        </div>
        <Link href={linkTo("/calculator")} className={QUIET + " gap-1 print:hidden"}>
          {w.top.calculator} <Arrow />
        </Link>
      </details>
    </section>
  ) : signedIn && !started ? (
    <section id="this-year" className="card scroll-mt-24 p-5 text-center sm:p-6" aria-labelledby="this-year-title">
      <h2 id="this-year-title" className="text-sm font-semibold uppercase tracking-wide text-sage">
        {w.top.title}
      </h2>
      <p className="mt-2 text-base leading-relaxed text-ink">{w.top.inAccount}</p>
      {notes ? <div className="mt-4">{notes}</div> : null}
      <div className="mt-4 flex flex-wrap justify-center gap-3 print:hidden">
        <Link href="/dashboard" className="btn-primary px-5 py-3 text-base">
          {w.top.openAccount}
        </Link>
        <Link href="/giving?type=zakat" className="btn-ghost px-5 py-3 text-base">
          {w.top.noteGiven}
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
      <Step key="work" id="work" n={++n} title={w.work.title}>
        <p className="text-base leading-relaxed text-ink">{started ? w.work.prices : w.work.new}</p>
        <Link href={linkTo(started ? "/calculator" : "/guide")} className="btn-primary w-full py-3 text-base">
          {started ? w.work.finish : w.work.start}
        </Link>
      </Step>,
    );
  }
  if (due > 0) {
    const allGiven = left <= 0.005;
    const again = reopenYear(now, draft, today);
    // Given and closed: nothing until the next day. Given before the day: a look at the figures when it comes.
    const next =
      closed && coming
        ? fmt(w.give.done, { date: longDate(coming) })
        : year.closes === null && year.day
          ? fmt(w.give.ahead, { date: longDate(year.day) })
          : null;
    // How much, to whom and when: for part of it, or for next year's early.
    const noteForm = (
      <form className="grid gap-3 border border-mist bg-paper p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] print:hidden" onSubmit={addGiven}>
        <MoneyInput id="my-amount" label={w.give.amount} currency={currency} value={amount} onChange={setAmount} intl={intl} decimal={draft.decimal} />
        <div>
          <label className="label mb-1.5" htmlFor="my-to">
            {w.give.to}
          </label>
          <input
            id="my-to"
            list="my-to-list"
            className="field"
            autoComplete="off"
            placeholder={w.give.toHint}
            value={to}
            maxLength={60}
            onChange={(e) => setTo(e.target.value)}
          />
          <datalist id="my-to-list">
            {w.give.toChoices.map((choice) => (
              <option key={choice} value={choice} />
            ))}
          </datalist>
        </div>
        <div>
          <label className="label mb-1.5" htmlFor="my-when">
            {w.give.on}
          </label>
          <input id="my-when" type="date" className="field" value={when || isoToday()} max={isoToday()} onChange={(e) => setWhen(e.target.value)} />
        </div>
        <div className="flex items-end">
          <button type="submit" className="btn-primary min-h-[48px] w-full px-5 text-base">
            {w.give.add}
          </button>
        </div>
      </form>
    );
    // A share a month, offered folded: the amount says enough.
    const monthly = plan.length ? (
      <details className="group border border-brass/50 bg-brass/5 px-4 print:hidden">
        <summary
          id="plan-title"
          className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-3 text-base font-medium text-ink nums [&::-webkit-details-marker]:hidden"
        >
          {fmt(w.give.plan, { amount: money(plan[0].amount) })}
          <span className="text-xl text-sage transition group-open:rotate-45" aria-hidden>
            +
          </span>
        </summary>
        <section className="pb-4" aria-labelledby="plan-title">
          <p className="text-sm text-sage">{w.give.planBody}</p>
          <ol className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {plan.map((p) => (
              <li key={p.day} className="border border-mist bg-surface px-2 py-2 text-center">
                <span className="block text-xs text-sage">{p.day === isoToday() ? w.give.today : monthDay(p.day)}</span>
                <span className="block text-sm font-medium text-ink nums">{money(p.amount)}</span>
              </li>
            ))}
          </ol>
          <CalendarButton
            className="btn-ghost mt-3 px-4"
            label={w.give.remind}
            onDownload={remindMonthly}
            event={monthlyEvent}
            googleLabel={w.give.google}
            fileLabel={w.reminders.file}
          />
        </section>
      </details>
    ) : null;
    steps.push(
      <Step key="given" id="given" n={++n} title={w.give.title} done={allGiven}>
        <div>
          <div className="h-3 overflow-hidden bg-mist" aria-hidden>
            <div
              className="h-full bg-pine transition-all"
              style={{ width: `${allGiven ? 100 : Math.min(100, Math.round((given / due) * 100))}%` }}
            />
          </div>
          <p className="mt-2 text-base font-medium text-ink nums" aria-live="polite">
            {closed
              ? fmt(w.give.of, {
                  given: formatMoney(closed.given, closed.currency, intl),
                  due: formatMoney(closed.due, closed.currency, intl),
                })
              : fmt(w.give.of, { given: money(given), due: money(due) })}{" "}
            ·{" "}
            {allGiven ? w.give.allGiven : fmt(w.give.left, { amount: money(left) })}
          </p>
        </div>

        {!allGiven && overdue !== null && overdue > 0 ? (
          <p className="border-s-4 border-brass bg-brass/5 px-4 py-3 text-base text-ink">
            {fmt(w.give.overdue, { days: daysText(overdue, intl) })}
          </p>
        ) : null}

        {allGiven ? null : (
          <>
            {/* Given already: one tap. Given some: the form for how much. */}
            <div className="grid gap-2 sm:grid-cols-2 print:hidden">
              <button type="button" className="btn-primary min-h-[52px] gap-2 px-4 text-base nums" onClick={gaveAll}>
                <IconCheckCircle className="h-5 w-5" />
                {fmt(given > 0.005 ? w.give.rest : w.give.all, { amount: money(left) })}
              </button>
              <button
                type="button"
                className="btn-ghost min-h-[52px] px-4 text-base"
                aria-expanded={noting}
                onClick={() => setNoting((v) => !v)}
              >
                {w.give.part}
              </button>
            </div>
            {noting ? noteForm : null}
            <ul className="print:hidden">
              <li>
                <Link href={linkTo("/who-can-receive")} className={QUIET + " gap-2"}>
                  <IconHeart className="h-5 w-5" />
                  {w.who} <Arrow />
                </Link>
              </li>
              <li>
                <Link href="/give" className={QUIET + " gap-1"}>
                  {w.give.where}
                  {suffix("/give")} <Arrow />
                </Link>
              </li>
              {neighbours ? (
                <li>
                  <Link href="/neighbours?zakat=1" className={QUIET + " gap-1"}>
                    {w.give.neighbours} <Arrow />
                  </Link>
                </li>
              ) : null}
            </ul>
            {monthly ? (
              monthly
            ) : !my.zakatDay ? (
              <p className="text-sm text-sage">
                {withLink(
                  w.give.chooseFirst,
                  <Link href="#zakat-day" className="font-medium text-pine hover:underline">
                    {w.give.chooseLink}
                  </Link>,
                )}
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
                  aria-label={fmt(w.give.remove, { amount: money(p.amount), date: shortDay(p.day) })}
                  onClick={() => keep(dropPayment(now, draft, p.id, today))}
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
            <p className="mt-1 text-sm text-sage">{w.dua}</p>
            {next ? <p className="mt-3 text-base leading-relaxed text-ink">{next}</p> : null}
            {year.closes !== null ? (
              <button
                type="button"
                className="btn-primary mt-4 px-5 py-3 text-base print:hidden"
                onClick={() => keep(closeThisYear(now, draft, today))}
              >
                {w.give.close}
              </button>
            ) : null}
            {again ? (
              <button type="button" className={QUIET + " mt-1 print:hidden"} onClick={() => keep(again)}>
                {w.give.reopen}
              </button>
            ) : null}
          </div>
        ) : null}

        {closed ? (
          <details className="group/early border-t border-mist pt-1 print:hidden">
            <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-3 text-base font-medium text-pine [&::-webkit-details-marker]:hidden">
              {w.give.early}
              <span className="text-xl text-sage transition group-open/early:rotate-45" aria-hidden>
                +
              </span>
            </summary>
            <div className="mt-2 space-y-4">
              {noteForm}
              {monthly}
            </div>
          </details>
        ) : null}
      </Step>,
    );
  }
  steps.push(<ZakatDayStep key="day" n={++n} my={my} save={save} w={w} locale={locale} />);
  // Nothing to keep safe until something is kept.
  if (keepsAnything) {
    steps.push(
      <Step key="keep" id="keep" n={++n} title={w.keep.title} className="print:hidden">
        <p className="text-base leading-relaxed text-ink">{w.keep.body}</p>
        <button
          type="button"
          className="btn-ghost w-full py-3 text-base"
          onClick={() => download(`mizan-${isoToday()}.json`, backupFile(readStoredValue, new Date()), "application/json")}
        >
          {w.keep.save}
        </button>
        <div className="flex flex-wrap gap-x-5">
          <button type="button" className={QUIET} onClick={() => fileInput.current?.click()}>
            {w.keep.restore}
          </button>
          <button type="button" className={QUIET} onClick={printIt}>
            {w.keep.print}
          </button>
        </div>
        {restored ? (
          <p className="text-sm font-medium text-pine" role="status">
            {restored}
          </p>
        ) : null}
        <MovePhone w={w.move} locale={locale} />
        {signedIn ? null : (
          <p className="border-t border-mist pt-4 text-sm text-sage">
            {withLink(
              w.keep.everyDevice,
              <Link href={started ? "/register?from=calculator" : "/register"} className="font-medium text-pine hover:underline">
                {w.keep.everyDeviceLink}
              </Link>,
            )}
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
      <MoveFromLink asked={moving || (!keepsAnything && window.location.hash === "#move")} w={w.move} locale={locale} />

      {top}

      <ol className="space-y-4">{steps}</ol>

      {/* Someone new here may have it all on another phone already. */}
      {!moving && !keepsAnything ? (
        <div className="text-base text-sage print:hidden">
          <p>{w.keep.otherPhone}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className="btn-ghost" onClick={() => setMoving(true)}>
              {w.keep.bringCode}
            </button>
            <button type="button" className="btn-ghost" onClick={() => fileInput.current?.click()}>
              {w.keep.restoreSaved}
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
            {w.alsoToDo}
          </h2>
          <ul className="mt-3 space-y-2">
            {alsoToDo.map((t) => (
              <li key={t.key}>
                <Link
                  href={linkTo(t.href)}
                  className="group flex items-center gap-3 border border-mist border-s-4 border-s-brass bg-surface px-4 py-3 transition hover:border-pine"
                >
                  <span className="flex-1 text-base font-medium text-ink">
                    {t.text}
                    {suffix(t.href)}
                  </span>
                  <span className="text-pine transition group-hover:translate-x-0.5 rtl:-scale-x-100" aria-hidden>
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {my.history.length ? (
        <Card id="record" title={w.record}>
          <ul className="mt-3 divide-y divide-mist border-y border-mist">
            {[...my.history].reverse().map((h) => (
              <li key={h.hijriYear} className="py-2 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-medium text-ink nums">{fmt(w.year, { year: h.hijriYear })}</span>
                  <span className="text-sage nums">
                    {fmt(w.recordLine, { given: formatMoney(h.given, h.currency, intl), due: formatMoney(h.due, h.currency, intl) })}
                  </span>
                  {recordLeft(h) > 0 ? <span className="w-5" /> : <IconCheckCircle className="h-5 w-5 text-pine" />}
                </div>
                {/* A year that passed with some of it not given: still owed. */}
                {recordLeft(h) > 0 ? (
                  <button type="button" className={QUIET + " nums print:hidden"} onClick={() => save(settleYear(my, h.hijriYear))}>
                    {fmt(w.give.rest, { amount: formatMoney(recordLeft(h), h.currency, intl) })}
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <section aria-labelledby="also-title">
        <h2 id="also-title" className="font-serif text-2xl text-ink">
          {w.everythingElse}
        </h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {also.map(({ key, Icon, title, status, href }) => (
            <li key={key}>
              <Link href={linkTo(href)} className="card group flex h-full items-center gap-3 px-4 py-3 transition hover:border-pine">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-pine/30 bg-pine/5 text-pine" aria-hidden>
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-medium text-ink">
                    {title}
                    {suffix(href)}
                  </span>
                  <span className="block text-sm text-sage nums">{status}</span>
                </span>
                <span className="text-pine transition group-hover:translate-x-0.5 rtl:-scale-x-100" aria-hidden>
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Once there is a day to come back for, keep the way back one tap away. */}
      {my.zakatDay ? (
        <InstallHint pitch={w.install.pitch} words={w.install} locale={locale} />
      ) : null}

      {/* The one way in for a copy, whether or not anything is kept yet. */}
      <input
        ref={fileInput}
        type="file"
        accept="application/json,.json"
        className="hidden"
        aria-label={w.keep.choose}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) restore(file);
          e.target.value = "";
        }}
      />
    </div>
  );
}
