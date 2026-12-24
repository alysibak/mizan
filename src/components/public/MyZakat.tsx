"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSignedIn } from "@/components/useSignedIn";
import CalendarButton from "@/components/CalendarButton";
import InstallHint from "@/components/InstallHint";
import MovePhone, { MoveFromLink } from "@/components/public/MovePhone";
import { IconArrow, IconCheckCircle, IconChevron, IconClose, IconHeart, IconQuestion, IconTick, IconYear } from "@/components/icons";
import { PAGE_ICONS } from "@/components/pageIcons";
import { useVisitorCurrency } from "@/components/public/VisitorCurrency";
import { useMyDraft } from "@/components/public/useMyDraft";
import NisabLine from "@/components/public/NisabLine";
import { BigFigure, Money } from "@/components/home/Money";
import { MoneyInput } from "@/components/ZakatCalculator";
import type { MyWords } from "@/components/public/my-words";
import { computeDraft, decimalMarkFor, parseAmount, type CalcLine } from "@/lib/calculator";
import { setErrorWords } from "@/lib/client-fetch";
import { readStoredValue, setStoredValue, useHydrated, useStoredState, useStoredValues } from "@/lib/client-store";
import { gregorianToHijri, ramadanStatus } from "@/lib/hijri";
import { daysCalendar } from "@/lib/ics";
import type { GoogleEvent } from "@/lib/google-calendar";
import { formatMoney, formatPercent } from "@/lib/money";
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
import { plainMoney } from "@/components/plain-money";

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

/** Links and buttons that sit quietly under a step's one big button: words, underlined. */
const QUIET =
  "inline-flex min-h-[44px] items-center text-start text-label font-semibold text-pine underline decoration-pine/40 decoration-1 underline-offset-[0.25em] hover:decoration-pine";

/** The same on the night panel, as Home writes them there. */
const NIGHT_LINK =
  "inline-flex min-h-[44px] items-center text-label font-semibold text-pine underline decoration-1 underline-offset-[0.25em] hover:text-nightInk";

/** A link on a line of its own, in a list set off by hairlines, with an arrow at the end. */
const LINE_BASE = "group flex min-h-[52px] items-center justify-between gap-4 py-2 text-base font-semibold";
const LINE = LINE_BASE + " text-pine";
/** The same for something to do: the words in ink. */
const LINE_INK = LINE_BASE + " text-ink hover:text-pine";
const lineArrow = (
  <IconArrow className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
);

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

/**
 * The zakat year as a line, as Home draws it: the part gone in ink, a pine
 * dot for today, a brass diamond for the zakat day at the end.
 */
function YearTrack({ progress, className = "" }: { progress: number; className?: string }) {
  const pct = Math.round(Math.min(1, Math.max(0, progress)) * 1000) / 10;
  // Today's dot stops short of the diamond; on the day itself it goes.
  const dot = pct >= 100 ? null : `min(calc(${pct}% - 5px), calc(100% - 34px))`;
  return (
    <div aria-hidden className={"relative h-3 " + className}>
      <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-mist" />
      <span className="absolute start-0 top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-ink" style={{ width: `${pct}%` }} />
      {dot ? (
        <span
          className="absolute top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-pine ring-2 ring-porcelain"
          style={{ insetInlineStart: dot }}
        />
      ) : null}
      <span className="absolute end-px top-1/2 h-[9px] w-[9px] -translate-y-1/2 rotate-45 bg-brass ring-2 ring-porcelain" />
    </div>
  );
}

/**
 * One of the numbered steps, drawn as the answer's are: a hairline above,
 * the number in Newsreader beside the title, no disc and no box. A step that
 * is done shows a tick where its number was.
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
    <li className={"border-t border-mist pb-8 pt-6 " + className}>
      <section id={id} className="scroll-mt-24" aria-labelledby={`${id}-title`}>
        <div className="flex items-baseline gap-3.5">
          <span className="w-5 shrink-0 font-serif text-[1.75rem] leading-none text-brassDeep nums" aria-hidden>
            {done ? <IconTick className="h-5 w-5 text-pine" /> : n}
          </span>
          <h2 id={`${id}-title`} className="font-serif text-h2 text-ink">
            {title}
          </h2>
        </div>
        <div className="mt-4 space-y-4 sm:ps-[2.125rem]">{children}</div>
      </section>
    </li>
  );
}

/**
 * Send this year's figures to someone who can check them: the phone's own
 * share sheet, or WhatsApp elsewhere. Only on the visitor's tap.
 */
function SendSummary({ text, title, label, className }: { text: string; title: string; label: string; className: string }) {
  if (typeof navigator.share === "function") {
    return (
      <button type="button" className={className} onClick={() => navigator.share({ title, text }).catch(() => undefined)}>
        {label}
      </button>
    );
  }
  return (
    <a className={className} href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer">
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
          <p className="font-serif text-display-md font-medium leading-tight text-ink">{named(zd)}</p>
          <p className="mt-1 text-base text-ink nums">
            {left === 0 ? w.day.today : fmt(w.day.inDays, { date: longDate(next), days: daysText(left, intl) })}
          </p>
          <YearTrack progress={progress} className="mt-4" />
          <p className="mt-2 text-sm text-sage">{w.day.progress}</p>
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
            className="btn-ghost w-full gap-3 text-base sm:w-auto sm:px-6"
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
            className={QUIET}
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
      <details className="group border-t border-mist">
        <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-3 text-base font-semibold text-pine [&::-webkit-details-marker]:hidden">
          {w.day.other}
          <IconChevron className="h-5 w-5 shrink-0 transition-transform duration-200 group-open:rotate-180" />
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
        <p className="mt-2 text-sm text-sage nums">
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

  if (!hydrated) return <div className="min-h-[24rem]" aria-busy="true" />;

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
        text: `${fmt(w.year, { year: h.hijriYear })} · ${fmt(w.give.left, { amount: plainMoney(recordLeft(h), h.currency, intl) })}`,
        href: "#record",
      })),
    ...list.filter((t) => !SAID_ABOVE.has(t.key)),
  ];

  // The guide asks about everything typed; registered accounts and money in
  // other currencies are changed in the calculator.
  const inGuide = !draft.foreign?.length && !outcome.lines.some((l) => l.key === "account");
  const change = inGuide ? (
    // A whole-page visit, not <Link>: the guide reads ?change as it opens.
    <a href={linkTo("/guide?change")} className={NIGHT_LINK}>
      {w.change}
    </a>
  ) : (
    <Link href={linkTo("/calculator")} className={NIGHT_LINK}>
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
  const note =
    "group flex min-h-[48px] items-center justify-between gap-4 border-s-2 border-brass py-1.5 ps-4 text-base font-semibold text-ink hover:text-pine";
  const soonHref = figures ? (inGuide ? "/guide?change" : "/calculator") : signedIn ? "/dashboard" : "/guide";
  const notes = urgent.length ? (
    <ul className="space-y-3">
      {urgent.map((t) => {
        const href = t.key === "soon" ? soonHref : t.href;
        const said = (
          <>
            <span>
              {t.text}
              {suffix(href)}
            </span>
            {lineArrow}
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
  const rate = formatPercent(result.rate, draft.basis === "solar" ? 3 : 1, intl);
  const nisabName = draft.standard === "gold" ? w.balance.nisabGold : w.balance.nisabSilver;
  // Prices may have moved since it was all given: the figure is then not
  // today's, and today's sums are not set beside it.
  const asNow = Math.abs(due - result.zakatDue) < 0.5;

  // This year's zakat as Home and the guide's answer show it: the zakat in
  // gold on the night panel, then what counts against the nisab, then the
  // sums, folded.
  const top = figures ? (
    <section id="this-year" className="scroll-mt-24" aria-labelledby="this-year-title">
      <div className="hero pb-4 md:pb-5">
        <h2 id="this-year-title">
          <span className="block text-label font-semibold text-nightSage">{w.top.title}</span>{" "}
          {due > 0 ? (
            <span className="mt-2 block text-gold">
              <BigFigure amount={due} currency={currency} locale={intl} />
            </span>
          ) : (
            <span className="mt-2 block py-1 font-serif text-display-md font-medium leading-tight text-nightInk md:text-display-lg">
              {w.noneDue}
            </span>
          )}
        </h2>
        {asNow && result.isDue ? (
          <p className="mt-3 text-base text-nightSage nums">{fmt(w.of, { rate, net: money(result.netZakatable) })}</p>
        ) : null}
        {lastYear ? (
          <p className="mt-1 text-sm text-nightSage nums">
            {fmt(w.top.lastYear, { year: fmt(w.year, { year: lastYear.hijriYear }), amount: money(lastYear.lastDue) })}{" "}
            {Math.abs(lastYear.change) < 0.5
              ? w.top.same
              : fmt(lastYear.change > 0 ? w.top.more : w.top.less, { amount: money(Math.abs(lastYear.change)) })}
          </p>
        ) : null}
        <div className="mt-4 flex flex-wrap items-center gap-x-6 border-t border-white/15 pt-1 print:hidden">
          {change}
          <SendSummary text={summary} title={w.eyebrow} label={w.top.send} className={NIGHT_LINK} />
        </div>
      </div>

      {asNow ? (
        <NisabLine
          net={result.netZakatable}
          nisab={result.nisab}
          currency={currency}
          intl={intl}
          labels={{ above: w.balance.above, below: w.balance.below, counts: w.balance.counts, nisab: nisabName }}
          className="mt-6"
        />
      ) : null}

      {jewellery ? <p className="mt-6 border-s-2 border-brass ps-4 text-base text-ink nums">{jewellery}</p> : null}
      {ratesMissing ? (
        <p className="mt-6 border-s-2 border-brass ps-4 text-base text-ink">
          {w.fields.foreign}: {w.rateMissing}
        </p>
      ) : null}
      {notes ? <div className="mt-6">{notes}</div> : null}

      {/* Its foot is the first step's hairline. */}
      <details className="group mt-6 border-t border-mist">
        <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold text-pine [&::-webkit-details-marker]:hidden">
          {w.top.workings}
          <IconChevron className="h-5 w-5 shrink-0 transition-transform duration-200 group-open:rotate-180" />
        </summary>
        <div className="mb-4 mt-1">
          <dl className="divide-y divide-mist border-y border-mist">
            {outcome.lines.map((l, i) => (
              <div key={`${l.account ?? l.key}-${i}`} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2.5">
                <dt className="min-w-0 grow basis-[8rem] text-base text-ink">{lineLabel(l)}</dt>
                {l.zakatablePortion === 0 && l.key === "jewellery" ? (
                  <dd className="ms-auto text-end text-sm text-sage nums">{fmt(w.top.notCounted, { amount: money(l.amount) })}</dd>
                ) : (
                  <dd className="ms-auto shrink-0 font-serif text-lg text-ink nums">{money(l.amount * l.zakatablePortion)}</dd>
                )}
              </div>
            ))}
            {result.deductibleLiabilities > 0 ? (
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2.5">
                <dt className="min-w-0 grow basis-[8rem] text-base text-ink">{w.debts}</dt>
                <dd className="ms-auto shrink-0 font-serif text-lg text-danger nums">−{money(result.deductibleLiabilities)}</dd>
              </div>
            ) : null}
          </dl>
          <Link href={linkTo("/calculator")} className={LINE + " mt-1 print:hidden"}>
            <span>
              {w.top.calculator}
              {suffix("/calculator")}
            </span>
            {lineArrow}
          </Link>
        </div>
      </details>
    </section>
  ) : signedIn && !started ? (
    // Signed in with nothing worked out on this phone: the account has it.
    <section id="this-year" className="scroll-mt-24" aria-labelledby="this-year-title">
      <div className="hero pb-6 md:pb-7">
        <h2 id="this-year-title" className="text-label font-semibold text-nightSage">
          {w.top.title}
        </h2>
        <p className="mt-2 text-lg leading-relaxed text-nightInk">{w.top.inAccount}</p>
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 print:hidden">
          <Link href="/dashboard" className="btn-night">
            {w.top.openAccount}
          </Link>
          <Link href="/giving?type=zakat" className={NIGHT_LINK}>
            {w.top.noteGiven}
          </Link>
        </div>
      </div>
      {notes ? <div className="mt-6">{notes}</div> : null}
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
        <Link href={linkTo(started ? "/calculator" : "/guide")} className="btn-primary w-full gap-3 sm:w-auto sm:px-6">
          {started ? w.work.finish : w.work.start}
          <IconArrow className="h-5 w-5" />
        </Link>
      </Step>,
    );
  }
  if (due > 0) {
    const allGiven = left <= 0.005;
    const share = allGiven ? 1 : Math.min(1, Math.max(0, given / due));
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
      <form className="card grid gap-4 p-4 sm:grid-cols-2 sm:p-5 print:hidden" onSubmit={addGiven}>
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
          <button type="submit" className="btn-primary w-full">
            {w.give.add}
          </button>
        </div>
      </form>
    );
    // A share a month, offered folded: the amount says enough.
    const monthly = plan.length ? (
      <details className="group">
        <summary
          id="plan-title"
          className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-3 text-base font-semibold text-ink nums [&::-webkit-details-marker]:hidden"
        >
          {fmt(w.give.plan, { amount: money(plan[0].amount) })}
          <IconChevron className="h-5 w-5 shrink-0 text-sage transition-transform duration-200 group-open:rotate-180" />
        </summary>
        <section className="pb-5" aria-labelledby="plan-title">
          <p className="text-base text-sage">{w.give.planBody}</p>
          <ol className="mt-3 divide-y divide-mist border-y border-mist">
            {plan.map((p) => (
              <li key={p.day} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2">
                <span className="text-base text-ink">{p.day === isoToday() ? w.give.today : monthDay(p.day)}</span>
                <Money amount={p.amount} currency={currency} locale={intl} className="ms-auto font-serif text-lg text-ink" />
              </li>
            ))}
          </ol>
          <CalendarButton
            className="btn-ghost mt-4 px-5"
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
        {/* Given against due, as Home shows it, then each gift as a line of the register. */}
        <div>
          <div className="bar" aria-hidden>
            {share > 0 ? (
              <span className="bar-fill transition-[width] duration-300" style={{ width: `${Math.max(share * 100, 1.5)}%` }} />
            ) : null}
          </div>
          <p className="mt-2 text-label font-semibold text-ink nums" aria-live="polite">
            {closed
              ? fmt(w.give.of, {
                  given: formatMoney(closed.given, closed.currency, intl),
                  due: formatMoney(closed.due, closed.currency, intl),
                })
              : fmt(w.give.of, { given: money(given), due: money(due) })}{" "}
            · {allGiven ? w.give.allGiven : fmt(w.give.left, { amount: money(left) })}
          </p>
        </div>

        {my.payments.length ? (
          <ul className="divide-y divide-mist border-y border-mist">
            {[...my.payments].reverse().map((p) => (
              <li key={p.id} className="flex min-h-[56px] flex-wrap items-center gap-x-3 py-1.5">
                <span className="min-w-0 grow basis-[7rem]">
                  <span className="block truncate text-base text-ink">{p.to || shortDay(p.day)}</span>
                  {p.to ? <span className="block text-sm text-sage">{shortDay(p.day)}</span> : null}
                </span>
                <span className="ms-auto flex min-w-0 flex-wrap items-center justify-end gap-x-3">
                  <Money amount={p.amount} currency={currency} locale={intl} className="font-serif text-lg font-medium text-ink" />
                  <button
                    type="button"
                    className="-me-[min(0.625rem,4vw)] flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-control text-sage hover:bg-paper hover:text-ink print:hidden"
                    aria-label={fmt(w.give.remove, { amount: money(p.amount), date: shortDay(p.day) })}
                    onClick={() => keep(dropPayment(now, draft, p.id, today))}
                  >
                    <IconClose className="h-4 w-4" />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        ) : null}

        {!allGiven && overdue !== null && overdue > 0 ? (
          <p className="border-s-2 border-brass ps-4 text-base text-ink">{fmt(w.give.overdue, { days: daysText(overdue, intl) })}</p>
        ) : null}

        {allGiven ? (
          <>
            {/* A prayer for acceptance, set as a verse; then the year is closed, or what comes next is said. */}
            <figure className="py-2 text-center">
              <blockquote lang="ar" dir="rtl" className="quran text-2xl text-pine sm:text-3xl">
                رَبَّنَا تَقَبَّلْ مِنَّا ۖ إِنَّكَ أَنتَ السَّمِيعُ الْعَلِيمُ
              </blockquote>
              <figcaption className="mt-2 text-sm text-sage">{w.dua}</figcaption>
            </figure>
            {next ? <p className="text-base leading-relaxed text-ink">{next}</p> : null}
            {year.closes !== null ? (
              <button
                type="button"
                className="btn-primary w-full sm:w-auto sm:px-6 print:hidden"
                onClick={() => keep(closeThisYear(now, draft, today))}
              >
                {w.give.close}
              </button>
            ) : null}
            {closed ? (
              <div className="divide-y divide-mist border-y border-mist print:hidden">
                {/* What is given now is for the next zakat day. */}
                <details className="group/early">
                  <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-3 text-base font-semibold text-pine [&::-webkit-details-marker]:hidden">
                    {w.give.early}
                    <IconChevron className="h-5 w-5 shrink-0 transition-transform duration-200 group-open/early:rotate-180" />
                  </summary>
                  <div className="space-y-4 pb-4">
                    {noteForm}
                    {monthly}
                  </div>
                </details>
                {again ? (
                  <button type="button" className={LINE + " w-full text-start"} onClick={() => keep(again)}>
                    {w.give.reopen}
                  </button>
                ) : null}
              </div>
            ) : null}
          </>
        ) : (
          <>
            {/* Given already: one tap. Given some: the form for how much,
                which then holds the screen's one main button. */}
            <div className="flex flex-col gap-2.5 sm:flex-row print:hidden">
              <button
                type="button"
                className={(noting ? "btn-ghost min-h-[52px] text-base md:min-h-[48px]" : "btn-primary") + " gap-2 nums sm:px-6"}
                onClick={gaveAll}
              >
                <IconCheckCircle className="h-5 w-5" />
                {fmt(given > 0.005 ? w.give.rest : w.give.all, { amount: money(left) })}
              </button>
              <button
                type="button"
                className="btn-ghost min-h-[52px] text-base sm:px-6 md:min-h-[48px]"
                aria-expanded={noting}
                onClick={() => setNoting((v) => !v)}
              >
                {w.give.part}
              </button>
            </div>
            {noting ? noteForm : null}

            {/* Where and to whom, then a share a month: lines set off by hairlines. */}
            <div className="divide-y divide-mist border-y border-mist print:hidden">
              <ul className="divide-y divide-mist">
                <li>
                  <Link href={linkTo("/who-can-receive")} className={LINE}>
                    <span className="flex items-center gap-3">
                      <IconHeart className="h-5 w-5 shrink-0" />
                      {w.who}
                    </span>
                    {lineArrow}
                  </Link>
                </li>
                <li>
                  <Link href="/give" className={LINE}>
                    <span>
                      {w.give.where}
                      {suffix("/give")}
                    </span>
                    {lineArrow}
                  </Link>
                </li>
                {neighbours ? (
                  <li>
                    <Link href="/neighbours?zakat=1" className={LINE}>
                      <span>{w.give.neighbours}</span>
                      {lineArrow}
                    </Link>
                  </li>
                ) : null}
              </ul>
              {monthly}
            </div>
            {!monthly && !my.zakatDay ? (
              <p className="text-sm text-sage">
                {withLink(
                  w.give.chooseFirst,
                  <Link href="#zakat-day" className="font-semibold text-pine underline decoration-pine/40 underline-offset-[0.2em] hover:decoration-pine">
                    {w.give.chooseLink}
                  </Link>,
                )}
              </p>
            ) : null}
          </>
        )}
      </Step>,
    );
  }
  steps.push(<ZakatDayStep key="day" n={++n} my={my} save={save} w={w} locale={locale} />);
  // Nothing to keep safe until something is kept.
  if (keepsAnything) {
    steps.push(
      <Step key="keep" id="keep" n={++n} title={w.keep.title} className="print:hidden">
        <p className="text-base leading-relaxed text-ink">{w.keep.body}</p>
        <div className="flex flex-col items-start gap-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6">
          <button
            type="button"
            className="btn-ghost w-full text-base sm:w-auto sm:px-6"
            onClick={() => download(`mizan-${isoToday()}.json`, backupFile(readStoredValue, new Date()), "application/json")}
          >
            {w.keep.save}
          </button>
          <div className="flex flex-wrap gap-x-6">
            <button type="button" className={QUIET} onClick={() => fileInput.current?.click()}>
              {w.keep.restore}
            </button>
            <button type="button" className={QUIET} onClick={printIt}>
              {w.keep.print}
            </button>
          </div>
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
              <Link
                href={started ? "/register?from=calculator" : "/register"}
                className="font-semibold text-pine underline decoration-pine/40 underline-offset-[0.2em] hover:decoration-pine"
              >
                {w.keep.everyDeviceLink}
              </Link>,
            )}
          </p>
        )}
      </Step>,
    );
  }

  return (
    <div>
      {/* Arriving from the old phone's code or picture. */}
      {/* The Menu's "Move to a new phone" lands here: on a phone with nothing
          kept yet, that means bringing it over, so the code form opens. */}
      <MoveFromLink asked={moving || (!keepsAnything && window.location.hash === "#move")} w={w.move} locale={locale} />

      {top}

      <ol className={"border-b border-mist " + (figures ? "" : top ? "mt-8" : "")}>{steps}</ol>

      {/* Someone new here may have it all on another phone already. */}
      {!moving && !keepsAnything ? (
        <div className="mt-6 print:hidden">
          <p className="text-base text-ink">{w.keep.otherPhone}</p>
          <div className="mt-1 flex flex-wrap gap-x-6">
            <button type="button" className={QUIET} onClick={() => setMoving(true)}>
              {w.keep.bringCode}
            </button>
            <button type="button" className={QUIET} onClick={() => fileInput.current?.click()}>
              {w.keep.restoreSaved}
            </button>
          </div>
        </div>
      ) : null}
      {restored && !keepsAnything ? (
        <p className="mt-3 text-sm font-medium text-danger" role="alert">
          {restored}
        </p>
      ) : null}

      {alsoToDo.length ? (
        <section className="mt-10 print:hidden" aria-labelledby="todo-title">
          <h2 id="todo-title" className="font-serif text-h2 text-ink">
            {w.alsoToDo}
          </h2>
          <ul className="mt-3 divide-y divide-mist border-y border-mist">
            {alsoToDo.map((t) => (
              <li key={t.key}>
                <Link href={linkTo(t.href)} className={LINE_INK}>
                  <span>
                    {t.text}
                    {suffix(t.href)}
                  </span>
                  <span className="text-pine">{lineArrow}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {my.history.length ? (
        <section id="record" className="mt-10 scroll-mt-24" aria-labelledby="record-title">
          <h2 id="record-title" className="font-serif text-h2 text-ink">
            {w.record}
          </h2>
          <ul className="mt-3 divide-y divide-mist border-y border-mist">
            {[...my.history].reverse().map((h) => (
              <li key={h.hijriYear} className="py-2">
                <div className="flex min-h-[36px] items-center gap-4">
                  <span className="shrink-0 text-base font-semibold text-ink nums">{fmt(w.year, { year: h.hijriYear })}</span>
                  <span className="min-w-0 flex-1 text-end text-sm text-sage nums">
                    {fmt(w.recordLine, { given: plainMoney(h.given, h.currency, intl), due: plainMoney(h.due, h.currency, intl) })}
                  </span>
                  {recordLeft(h) > 0 ? <span className="w-5 shrink-0" /> : <IconCheckCircle className="h-5 w-5 shrink-0 text-pine" />}
                </div>
                {/* A year that passed with some of it not given: still owed. */}
                {recordLeft(h) > 0 ? (
                  <button type="button" className={QUIET + " nums print:hidden"} onClick={() => save(settleYear(my, h.hijriYear))}>
                    {fmt(w.give.rest, { amount: plainMoney(recordLeft(h), h.currency, intl) })}
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mt-10" aria-labelledby="also-title">
        <h2 id="also-title" className="font-serif text-h2 text-ink">
          {w.everythingElse}
        </h2>
        <ul className="mt-3 divide-y divide-mist border-y border-mist">
          {also.map(({ key, Icon, title, status, href }) => (
            <li key={key}>
              <Link href={linkTo(href)} className="group flex min-h-[64px] items-center gap-4 py-3">
                <Icon className="h-6 w-6 shrink-0 text-sage" />
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-semibold leading-snug text-ink">
                    {title}
                    {suffix(href)}
                  </span>
                  <span className="block text-sm text-sage nums">{status}</span>
                </span>
                <span className="text-pine">{lineArrow}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Once there is a day to come back for, keep the way back one tap away. */}
      {my.zakatDay ? (
        <InstallHint pitch={w.install.pitch} words={w.install} locale={locale} className="mt-10 rounded-card bg-surface" />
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
