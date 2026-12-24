import { userToday } from "./today";

const DAY = 86_400_000;

/** A stored timestamp as a Date: ISO ("2026-12-22T08:00:00.000Z") or SQLite's ("2026-12-22 08:00:00", UTC). */
function readStamp(stamp: string): Date | null {
  const iso = stamp.includes("T") ? stamp : `${stamp.replace(" ", "T")}Z`;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Whole calendar days, in the person's own time zone, from when a figure was
 * last entered or confirmed to today. Null when it was never recorded.
 */
export function daysSince(
  stamp: string | null | undefined,
  timeZone: string | null | undefined,
  now: Date = new Date(),
): number | null {
  if (!stamp) return null;
  const then = readStamp(stamp);
  if (!then) return null;
  const days = Math.round((userToday(timeZone, now).getTime() - userToday(timeZone, then).getTime()) / DAY);
  return Math.max(0, days);
}

/**
 * How long ago, as the language says it: "today", "yesterday", "3 days ago",
 * "last week", "5 months ago", "2 years ago". Days for the first week, then
 * weeks, then months, then years.
 */
export function agoWords(days: number, intl: string): string {
  const rtf = new Intl.RelativeTimeFormat(intl, { numeric: "auto" });
  if (days < 7) return rtf.format(-days, "day");
  if (days < 30) return rtf.format(-Math.floor(days / 7), "week");
  if (days < 365) return rtf.format(-Math.max(1, Math.floor(days / 30.44)), "month");
  return rtf.format(-Math.floor(days / 365), "year");
}

/** After this many days with no figure entered or confirmed, Mizan suggests going through them. */
export const STALE_AFTER_DAYS = 90;

/**
 * Days since any figure was last entered or confirmed: the freshest of them,
 * because touching one means the person has been looking. Figures from
 * before dates were kept are left out; null when none has a date.
 */
export function daysSinceAnyUpdate(
  stamps: readonly (string | null | undefined)[],
  timeZone: string | null | undefined,
  now: Date = new Date(),
): number | null {
  let freshest: number | null = null;
  for (const stamp of stamps) {
    const days = daysSince(stamp, timeZone, now);
    if (days !== null && (freshest === null || days < freshest)) freshest = days;
  }
  return freshest;
}

/** Days since any figure was entered or confirmed, when it is long enough to say so; otherwise null. */
export function staleDays(
  stamps: readonly (string | null | undefined)[],
  timeZone: string | null | undefined,
  now: Date = new Date(),
): number | null {
  const days = daysSinceAnyUpdate(stamps, timeZone, now);
  return days !== null && days >= STALE_AFTER_DAYS ? days : null;
}

/**
 * Whether every figure was entered or confirmed today, in the person's own
 * time zone: then there is nothing yet to bring up to date. A figure from
 * before dates were kept is not from today; with no figures at all, false.
 */
export function allUpdatedToday(
  stamps: readonly (string | null | undefined)[],
  timeZone: string | null | undefined,
  now: Date = new Date(),
): boolean {
  return stamps.length > 0 && stamps.every((stamp) => daysSince(stamp, timeZone, now) === 0);
}
