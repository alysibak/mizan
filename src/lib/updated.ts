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
