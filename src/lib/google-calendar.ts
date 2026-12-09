// Google Calendar's own "add an event" link, for Android phones. The Google
// Calendar app there cannot open a calendar (.ics) file: Google lets you
// import one only on a computer, so on most Android phones the file stays in
// Downloads. This link, opened in a new tab, goes to the Calendar app
// instead, with the event filled in and ready to save.

const RENDER = "https://calendar.google.com/calendar/render";

/** One event for Google Calendar: a whole day, or a time on that day. */
export interface GoogleEvent {
  title: string;
  /** The day, YYYY-MM-DD; for a repeat, the first one. */
  day: string;
  /** A time of day, "HH:MM", wherever the phone is; without it, the whole day. */
  time?: string;
  /** How long, with a time. */
  minutes?: number;
  details?: string;
  /** An iCalendar repeat rule without "RRULE:", e.g. "FREQ=MONTHLY;COUNT=6". */
  repeat?: string;
}

/** The day a number of days on, YYYY-MM-DD. */
export function addDays(day: string, days: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const compact = (day: string) => day.replace(/-/g, "");

/**
 * Google's dates: a whole day runs to the start of the next
 * (YYYYMMDD/YYYYMMDD); a time has no Z, so it stays the phone's own time.
 */
function dates(e: GoogleEvent): string {
  if (!e.time) return `${compact(e.day)}/${compact(addDays(e.day, 1))}`;
  const [h, m] = e.time.split(":").map(Number);
  const start = new Date(`${e.day}T00:00:00Z`).getTime() + (h * 60 + m) * 60_000;
  const stamp = (t: number) => new Date(t).toISOString().slice(0, 19).replace(/[-:]/g, "");
  return `${stamp(start)}/${stamp(start + (e.minutes ?? 15) * 60_000)}`;
}

/** The link that opens a new event in Google Calendar, filled in. */
export function googleCalendarUrl(e: GoogleEvent): string {
  const params: [string, string][] = [
    ["action", "TEMPLATE"],
    ["text", e.title],
    ["dates", dates(e)],
  ];
  if (e.details) params.push(["details", e.details]);
  if (e.repeat) params.push(["recur", `RRULE:${e.repeat}`]);
  // Every value percent-encoded, a space as %20: never "+", which not every
  // reader of the link takes for a space.
  return `${RENDER}?${params.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&")}`;
}

/**
 * Google Calendar's "add a calendar from its link", for a calendar feed.
 * Google allows this only in a browser on a computer, not in its phone apps.
 */
export function googleSubscribeUrl(feed: string): string {
  return `${RENDER}?cid=${encodeURIComponent(feed.replace(/^https?:/, "webcal:"))}`;
}

/** An Android phone or tablet, by what the browser says of itself. */
export function isAndroid(nav: { userAgent?: string; userAgentData?: { platform?: string } | null }): boolean {
  return /android/i.test(nav.userAgentData?.platform ?? "") || /android/i.test(nav.userAgent ?? "");
}
