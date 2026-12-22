// Calendar-day helpers. Dates are stored as YYYY-MM-DD strings, which compare
// correctly as plain strings, so everything here works on that shape.

const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

/** True for a real calendar day in YYYY-MM-DD form (rejects 2025-02-30). */
export function isIsoDay(value: string): boolean {
  const m = ISO_DAY.exec(value);
  if (!m) return false;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (y < 1900 || y > 2999) return false;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return (
    dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d
  );
}

/** The UTC calendar day of a Date, as YYYY-MM-DD. */
export function isoDay(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** The viewer's local calendar day. Use in the browser for form defaults. */
export function localIsoDay(d: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Shift a YYYY-MM-DD day by whole days. */
export function addDays(day: string, days: number): string {
  return isoDay(new Date(Date.parse(`${day}T00:00:00Z`) + days * MS_PER_DAY));
}

/**
 * A day as people write it, "19 Oct 2026", from YYYY-MM-DD or a stored
 * timestamp ("2026-10-19T…" or "2026-10-19 08:00:00"). Read as a calendar
 * day, so no time zone moves it; anything unreadable comes back unchanged.
 */
export function readableDay(value: string | Date, locale = "en-GB"): string {
  const day = value instanceof Date ? isoDay(value) : value.slice(0, 10);
  if (!isIsoDay(day)) return String(value);
  return new Date(`${day}T12:00:00Z`).toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** A day with its weekday, as the language writes it: "Wed, 6 Jan 2027". */
export function weekdayDay(value: string | Date, locale = "en-GB"): string {
  const day = value instanceof Date ? isoDay(value) : value.slice(0, 10);
  if (!isIsoDay(day)) return String(value);
  return new Date(`${day}T12:00:00Z`).toLocaleDateString(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
