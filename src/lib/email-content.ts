// What Mizan's emails say, in the account's language (the words are in
// i18n/emails.ts), and when a hawl reminder is due. Pure functions, so the
// wording and timing are tested without sending anything.

import { appMessagesFor } from "@/i18n/app";
import { appFormats, hijriWords } from "@/i18n/app/formats";
import { daysText, fmt, type Locale } from "@/i18n/config";
import { EMAILS, type EmailWords } from "@/i18n/emails";
import { daysBetween, formatHijri, type HijriCalendar } from "./hijri";
import type { EmailMessage } from "./email";

/** Reset links are short-lived; a confirmation link can wait a day. */
export const RESET_LINK_MINUTES = 30;
export const VERIFY_LINK_HOURS = 24;

/** Days before the hawl day that the first reminder goes out. */
export const REMINDER_LEAD_DAYS = 7;

/** A day-of reminder still goes out this many days late (missed runs). */
export const REMINDER_GRACE_DAYS = 2;

export type ReminderKind = "week" | "day";

export interface ReminderDue {
  kind: ReminderKind;
  /** Days until the hawl day: 0 on the day, negative when late. */
  daysLeft: number;
}

/**
 * Which reminder, if any, is due today for a hawl ending on `dueDay`. The
 * lead reminder goes out on the first run within the last week (so someone
 * who opts in three days ahead still gets it); the day-of one on the day or
 * shortly after. A hawl day long past gets nothing: that is for the app to
 * show, not for an email that says "today".
 */
export function reminderDue(dueDay: string, today: Date): ReminderDue | null {
  const daysLeft = daysBetween(today, new Date(`${dueDay}T00:00:00Z`));
  if (daysLeft > REMINDER_LEAD_DAYS || daysLeft < -REMINDER_GRACE_DAYS) return null;
  return { kind: daysLeft <= 0 ? "day" : "week", daysLeft };
}

/** Recorded after sending, so each reminder goes out once. */
export function reminderKey(dueDay: string, kind: ReminderKind): string {
  return `${dueDay}:${kind}`;
}

/** Each part a paragraph of its own; a link a line of its own. */
const paragraphs = (...parts: string[]) => parts.join("\n\n");

/** "Assalamu alaikum Aisha,": by the first name, or by none. */
function greeting(w: EmailWords, name: string): string {
  const first = name.trim().split(/\s+/)[0];
  return first ? fmt(w.greeting, { name: first }) : w.greeting.replace(/\s*\{name\}/, "");
}

const signOff = (w: EmailWords) => paragraphs("— Mizan", w.signOff);

export function verifyEmailMessage(opts: { to: string; name: string; link: string; locale: Locale }): EmailMessage {
  const w = EMAILS[opts.locale];
  return {
    to: opts.to,
    subject: w.verify.subject,
    text: paragraphs(
      greeting(w, opts.name),
      w.verify.why,
      opts.link,
      fmt(w.verify.once, { hours: VERIFY_LINK_HOURS }),
      signOff(w),
    ),
  };
}

export function resetEmailMessage(opts: { to: string; link: string; locale: Locale }): EmailMessage {
  const w = EMAILS[opts.locale];
  return {
    to: opts.to,
    subject: w.reset.subject,
    text: paragraphs(w.reset.why, opts.link, fmt(w.reset.once, { minutes: RESET_LINK_MINUTES }), signOff(w)),
  };
}

/** The day in both calendars, as the language writes them. */
function bothDates(day: string, calendar: HijriCalendar, locale: Locale): string {
  const { dates } = appFormats(locale);
  const long = new Intl.DateTimeFormat(dates, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${day}T00:00:00Z`));
  const hijri = formatHijri(day, calendar, hijriWords(appMessagesFor(locale)));
  // Turkish writes the era in brackets of its own: "1 Ramazan 1448 (Hicri)".
  return hijri.includes("(") ? `${long}, ${hijri}` : `${long} (${hijri})`;
}

export function reminderEmailMessage(opts: {
  to: string;
  name: string;
  dueDay: string;
  due: ReminderDue;
  calendar: HijriCalendar;
  link: string;
  locale: Locale;
}): EmailMessage {
  const w = EMAILS[opts.locale];
  const { reminder } = w;
  const { kind, daysLeft } = opts.due;
  const subject =
    kind === "day"
      ? reminder.subject.today
      : daysLeft === 1
        ? reminder.subject.tomorrow
        : fmt(reminder.subject.ahead, { days: daysText(daysLeft, appFormats(opts.locale).intl) });
  const lead = kind === "week" ? reminder.ahead : daysLeft === 0 ? reminder.today : reminder.past;
  const date = bothDates(opts.dueDay, opts.calendar, opts.locale);
  return {
    to: opts.to,
    subject,
    text: paragraphs(
      greeting(w, opts.name),
      `${fmt(lead, { date })} ${reminder.what}`,
      `${reminder.open}\n${opts.link}`,
      reminder.stop,
      signOff(w),
    ),
  };
}
