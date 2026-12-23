/** A minimal iCalendar file for the hawl due day. No amounts are included. */

function icsDay(day: string): string {
  return day.replace(/-/g, "");
}

/** Text escaped for an iCalendar property value (RFC 5545 §3.3.11). */
function icsText(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

function nextDay(day: string): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/**
 * The zakat day's words in a calendar app, in the account's language
 * (`t.calendarFile` in src/i18n/app). Never any amounts.
 */
export interface HawlWords {
  summary: string;
  /** By the Islamic calendar the account counts with. */
  description: { lunar: string; ummAlQura: string };
  /** The reminder the day before, in a subscribed calendar. */
  tomorrow: string;
  /** The subscribed calendar's name. */
  feedName: string;
}

/** The English words, as the account's English file has them (a test keeps the two the same). */
export const HAWL_WORDS_EN: HawlWords = {
  summary: "Mizan — your zakat day",
  description: {
    lunar: "One lunar year is complete. Confirm with local moon-sighting before paying. Open Mizan → Zakat.",
    ummAlQura: "One Umm al-Qura year is complete. Confirm with local moon-sighting before paying. Open Mizan → Zakat.",
  },
  tomorrow: "Your zakat day is tomorrow",
  feedName: "Mizan hawl",
};

/** The zakat day's own title and note, where no others are given. */
export function hawlWords(
  calendarLabel: string,
  words: HawlWords = HAWL_WORDS_EN,
): { summary: string; description: string } {
  const ummAlQura = /qura/i.test(calendarLabel);
  return { summary: words.summary, description: ummAlQura ? words.description.ummAlQura : words.description.lunar };
}

export function hawlCalendar(opts: {
  /** YYYY-MM-DD hawl due day; null gives an empty calendar. */
  dueDay: string | null;
  /** The days after it, each an event of its own (for subscribed feeds). */
  later?: string[];
  calendarLabel: string;
  now?: Date;
  /** Include a reminder the day before (for subscribed feeds). */
  alarm?: boolean;
  /** Feed name shown by calendar apps. */
  name?: string;
  /** The event's title and note, e.g. in the visitor's language. */
  summary?: string;
  description?: string;
  /** A stable id for a reminder that is not the zakat day itself. */
  uid?: string;
  /** The zakat day's own words, in the account's language. */
  words?: HawlWords;
}): string {
  const stamp = (opts.now ?? new Date()).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Mizan//Hawl//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
  ];
  if (opts.name) {
    lines.push(`X-WR-CALNAME:${icsText(opts.name)}`, "REFRESH-INTERVAL;VALUE=DURATION:PT12H", "X-PUBLISHED-TTL:PT12H");
  }
  for (const day of opts.dueDay ? [opts.dueDay, ...(opts.later ?? [])] : []) {
    const words = hawlWords(opts.calendarLabel, opts.words);
    lines.push(
      "BEGIN:VEVENT",
      `UID:${opts.uid ?? `hawl-${icsDay(day)}`}@mizan.app`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${icsDay(day)}`,
      `DTEND;VALUE=DATE:${icsDay(nextDay(day))}`,
      `SUMMARY:${icsText(opts.summary ?? words.summary)}`,
      `DESCRIPTION:${icsText(opts.description ?? words.description)}`,
      "TRANSP:TRANSPARENT",
    );
    if (opts.alarm) {
      lines.push(
        "BEGIN:VALARM",
        "ACTION:DISPLAY",
        `DESCRIPTION:${icsText((opts.words ?? HAWL_WORDS_EN).tomorrow)}`,
        "TRIGGER:-P1D",
        "END:VALARM",
      );
    }
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return `${lines.join("\r\n")}\r\n`;
}

/**
 * Reminders for a giving plan: one short event per evening at a local time
 * (floating, so it follows the phone wherever it is), each with its own
 * alert. `events` carry their own words, in the visitor's language.
 */
export function eveningsCalendar(opts: {
  events: { day: string; summary: string; description: string }[];
  /** Local time of day, "HH:MM". */
  time?: string;
  uid: string;
  now?: Date;
}): string {
  const stamp = (opts.now ?? new Date()).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const [hh, mm] = (opts.time ?? "19:30").split(":");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Mizan//Plan//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  for (const e of opts.events) {
    const start = `${icsDay(e.day)}T${hh}${mm}00`;
    const endMinutes = Number(hh) * 60 + Number(mm) + 15;
    const end = `${icsDay(e.day)}T${String(Math.floor(endMinutes / 60) % 24).padStart(2, "0")}${String(endMinutes % 60).padStart(2, "0")}00`;
    lines.push(
      "BEGIN:VEVENT",
      `UID:${opts.uid}-${icsDay(e.day)}@mizan.app`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${start}`,
      `DTEND:${end}`,
      `SUMMARY:${icsText(e.summary)}`,
      `DESCRIPTION:${icsText(e.description)}`,
      "TRANSP:TRANSPARENT",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${icsText(e.summary)}`,
      "TRIGGER:PT0S",
      "END:VALARM",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return `${lines.join("\r\n")}\r\n`;
}

/**
 * Whole-day events, each with a reminder a week before and another on the
 * morning of the day: for a zakat day that falls on a different Gregorian
 * date each year, so it cannot be a simple yearly repeat.
 */
export function daysCalendar(opts: {
  events: { day: string; summary: string; description: string }[];
  uid: string;
  now?: Date;
  /** Also remind a week before; off for something that comes every month. */
  weekBefore?: boolean;
  /** That reminder's words, in the page's language: "{summary}: in a week". */
  weekWords?: string;
}): string {
  const stamp = (opts.now ?? new Date()).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Mizan//Zakat day//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  for (const e of opts.events) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${opts.uid}-${icsDay(e.day)}@mizan.app`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${icsDay(e.day)}`,
      `DTEND;VALUE=DATE:${icsDay(nextDay(e.day))}`,
      `SUMMARY:${icsText(e.summary)}`,
      `DESCRIPTION:${icsText(e.description)}`,
      "TRANSP:TRANSPARENT",
      ...(opts.weekBefore === false
        ? []
        : ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${icsText((opts.weekWords ?? "{summary}: in a week").replace("{summary}", e.summary))}`, "TRIGGER:-P7D", "END:VALARM"]),
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${icsText(e.summary)}`,
      "TRIGGER:PT9H",
      "END:VALARM",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return `${lines.join("\r\n")}\r\n`;
}

/**
 * A whole-day event on the given weekdays each week, from `start` up to the
 * day before `until`, reminding the evening before: for making up fasts on
 * Mondays and Thursdays, the days the Prophet ﷺ liked to fast.
 */
export function weeklyCalendar(opts: {
  start: string;
  until: string;
  /** iCalendar weekday codes, e.g. ["MO", "TH"]. */
  days: string[];
  summary: string;
  description: string;
  /** The alarm the evening before, in the page's language. */
  alarm?: string;
  uid: string;
  now?: Date;
}): string {
  const stamp = (opts.now ?? new Date()).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  return `${[
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Mizan//Fasts//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${opts.uid}@mizan.app`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${icsDay(opts.start)}`,
    `DTEND;VALUE=DATE:${icsDay(nextDay(opts.start))}`,
    `RRULE:FREQ=WEEKLY;BYDAY=${opts.days.join(",")};UNTIL=${icsDay(opts.until)}`,
    `SUMMARY:${icsText(opts.summary)}`,
    `DESCRIPTION:${icsText(opts.description)}`,
    "TRANSP:TRANSPARENT",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${icsText(opts.alarm ?? `Tomorrow: ${opts.summary}`)}`,
    // The evening before: time to eat suhoor and make the intention.
    "TRIGGER:-PT4H",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n")}\r\n`;
}
