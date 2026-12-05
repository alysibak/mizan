/**
 * Reminders that pop up on a phone: what a phone may ask for, checked before
 * anything is kept, and which reminders are due on a run of the job that
 * sends them. Pure, so it is tested. Nothing here carries who someone is or
 * what they have: a push address, a language, a time zone and a Hijri day.
 */
import { Buffer } from "buffer";
import { isLocale, localePath, type Locale } from "@/i18n/config";
import { messagesFor } from "@/i18n/messages";
import { daysBetween, ramadanStatus } from "./hijri";
import { lastZakatDay, type ZakatDay } from "./my-zakat";
import { isValidTimeZone, userToday } from "./today";

/**
 * The push services of the browsers people use. A phone's push address is a
 * link to one of them; anything else is refused, so Mizan never sends a
 * request to an address someone made up.
 */
const PUSH_HOSTS = [
  /^fcm\.googleapis\.com$/,
  /^android\.googleapis\.com$/,
  /(^|\.)push\.services\.mozilla\.com$/,
  /(^|\.)notify\.windows\.com$/,
  /(^|\.)push\.apple\.com$/,
];

/** Reminders arrive in the phone's daytime; a run outside these hours leaves them for the next. */
export const PUSH_HOURS = { from: 8, to: 21 } as const;
/** A run can be missed: the zakat-day reminder still goes out this many days late. */
export const PUSH_GRACE_DAYS = 2;
/** "A week before Ramadan": sent this many days before it, at the most and the least. */
export const RAMADAN_WINDOW = { most: 7, least: 4 } as const;

export interface PushSubscribe {
  endpoint: string;
  p256dh: string;
  auth: string;
  locale: Locale;
  timezone: string | null;
  /** A reminder a week before Ramadan. */
  ramadan: boolean;
  /** A reminder on this zakat day each year. */
  zakatDay: ZakatDay | null;
}

export function isPushEndpoint(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 1024) return false;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  return (
    url.protocol === "https:" &&
    !url.username &&
    !url.password &&
    url.port === "" &&
    PUSH_HOSTS.some((host) => host.test(url.hostname))
  );
}

/** A key in the URL-safe base64 browsers give, as bytes. */
function keyBytes(value: unknown): Buffer | null {
  if (typeof value !== "string" || value.length > 200 || !/^[A-Za-z0-9_-]+={0,2}$/.test(value)) return null;
  return Buffer.from(value, "base64url");
}

function readZakatDay(value: unknown): ZakatDay | null | undefined {
  if (value === null || value === undefined) return null;
  if (typeof value !== "object") return undefined;
  const { month, day } = value as Record<string, unknown>;
  if (!Number.isInteger(month) || !Number.isInteger(day)) return undefined;
  if ((month as number) < 1 || (month as number) > 12 || (day as number) < 1 || (day as number) > 29) return undefined;
  return { month: month as number, day: day as number };
}

/**
 * Turning reminders on, or changing which: the phone's subscription as the
 * browser gives it (`subscription.toJSON()`), its language and time zone,
 * and what it wants. At least one reminder; turning them all off is a
 * DELETE.
 */
export function readPushSubscribe(input: unknown): PushSubscribe | null {
  if (!input || typeof input !== "object") return null;
  const v = input as Record<string, unknown>;
  const sub = v.subscription as Record<string, unknown> | null | undefined;
  if (!sub || typeof sub !== "object" || !isPushEndpoint(sub.endpoint)) return null;
  const keys = sub.keys as Record<string, unknown> | null | undefined;
  if (!keys || typeof keys !== "object") return null;
  const p256dh = keyBytes(keys.p256dh);
  const auth = keyBytes(keys.auth);
  // An uncompressed P-256 point, and the 16-byte secret.
  if (!p256dh || p256dh.length !== 65 || p256dh[0] !== 4 || !auth || auth.length !== 16) return null;
  if (typeof v.locale !== "string" || !isLocale(v.locale)) return null;
  const timezone =
    typeof v.timezone === "string" && v.timezone.length <= 64 && isValidTimeZone(v.timezone) ? v.timezone : null;
  const zakatDay = readZakatDay(v.zakatDay);
  if (zakatDay === undefined) return null;
  const ramadan = v.ramadan === true;
  if (!ramadan && !zakatDay) return null;
  return {
    endpoint: sub.endpoint,
    p256dh: p256dh.toString("base64url"),
    auth: auth.toString("base64url"),
    locale: v.locale,
    timezone,
    ramadan,
    zakatDay,
  };
}

/**
 * What counts as sent already when a phone turns reminders on or changes
 * them: its owner is on Mizan at that moment, so a zakat day that is today
 * or just gone, or a Ramadan less than a week away, is not sent on the next
 * run. The next one is.
 */
export function sentAtStart(
  input: Pick<PushSubscribe, "timezone" | "zakatDay">,
  now: Date,
): { ramadanSentFor: number | null; zakatSentFor: string | null } {
  const today = userToday(input.timezone, now);
  const ramadan = ramadanStatus(today);
  return {
    ramadanSentFor: ramadan.inRamadan || ramadan.daysUntil <= RAMADAN_WINDOW.most ? ramadan.hijriYear : null,
    zakatSentFor: input.zakatDay ? lastZakatDay(input.zakatDay, today).toISOString().slice(0, 10) : null,
  };
}

/** Turning reminders off: the phone's push address. */
export function readPushStop(input: unknown): string | null {
  if (!input || typeof input !== "object") return null;
  const endpoint = (input as Record<string, unknown>).endpoint;
  return isPushEndpoint(endpoint) ? endpoint : null;
}

export interface PushRow {
  id: string;
  locale: string;
  timezone: string | null;
  ramadan: boolean;
  zakatMonth: number | null;
  zakatDay: number | null;
  ramadanSentFor: number | null;
  zakatSentFor: string | null;
}

export type PushKind = "ramadan" | "zakat";

export interface PushDue {
  id: string;
  kind: PushKind;
  locale: Locale;
  /** Recorded once sent: the Hijri year of that Ramadan, or the zakat day (YYYY-MM-DD). */
  sentFor: number | string;
}

/** The hour of the day (0–23) on the phone's clock. */
export function localHour(timeZone: string | null, now: Date): number {
  if (!timeZone || !isValidTimeZone(timeZone)) return now.getUTCHours();
  const hour = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", hourCycle: "h23" })
    .formatToParts(now)
    .find((p) => p.type === "hour")?.value;
  return Number(hour) % 24;
}

/**
 * What to send on this run. One reminder per phone per run: on the rare day
 * both are due, the zakat day goes first and Ramadan's on the next run. A
 * phone whose time zone is in the night now waits for a run in its daytime.
 */
export function pushesDue(rows: PushRow[], now: Date): PushDue[] {
  return rows.flatMap((row): PushDue[] => {
    const timezone = row.timezone && isValidTimeZone(row.timezone) ? row.timezone : null;
    const hour = localHour(timezone, now);
    if (hour < PUSH_HOURS.from || hour >= PUSH_HOURS.to) return [];
    const today = userToday(timezone, now);
    const locale: Locale = isLocale(row.locale) ? row.locale : "en";

    if (row.zakatMonth && row.zakatDay) {
      const day = lastZakatDay({ month: row.zakatMonth, day: row.zakatDay }, today);
      const key = day.toISOString().slice(0, 10);
      if (daysBetween(day, today) <= PUSH_GRACE_DAYS && row.zakatSentFor !== key) {
        return [{ id: row.id, kind: "zakat", locale, sentFor: key }];
      }
    }
    if (row.ramadan) {
      const ramadan = ramadanStatus(today);
      if (
        !ramadan.inRamadan &&
        ramadan.daysUntil <= RAMADAN_WINDOW.most &&
        ramadan.daysUntil >= RAMADAN_WINDOW.least &&
        row.ramadanSentFor !== ramadan.hijriYear
      ) {
        return [{ id: row.id, kind: "ramadan", locale, sentFor: ramadan.hijriYear }];
      }
    }
    return [];
  });
}

export interface PushMessage {
  title: string;
  body: string;
  /** The page a tap opens. */
  url: string;
  /** A newer reminder of the same kind replaces an older one still showing. */
  tag: PushKind;
}

/**
 * The words, in the phone's language. A tap opens the home page: a visitor
 * starts working it out from there, and an account holder's home page is
 * their own.
 */
export function pushMessage(kind: PushKind, locale: Locale): PushMessage {
  const m = messagesFor(locale);
  const words =
    kind === "ramadan"
      ? { title: m.ramadan.reminderSummary, body: m.ramadan.reminderBody }
      : { title: m.guide.result.reminderSummary, body: m.guide.result.reminderBody };
  return { ...words, url: localePath(locale, "/"), tag: kind };
}
