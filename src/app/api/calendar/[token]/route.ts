import { eq } from "drizzle-orm";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { hashFeedToken } from "@/lib/calendar-feed";
import { TOKEN_PATTERN } from "@/lib/one-time-tokens";
import { hawlDueDate, parseHijriCalendar, zakatDayFrom } from "@/lib/hijri";
import { isIsoDay, isoDay } from "@/lib/dates";
import { hawlCalendar } from "@/lib/ics";
import { userToday } from "@/lib/today";
import { isLocale } from "@/i18n/config";
import { appMessagesFor } from "@/i18n/app";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ token: string }> };

/**
 * A private calendar subscription with the hawl reckoning day and a reminder
 * the day before. Calendar apps poll it, so reminders need no push
 * service. It carries a date only — never amounts.
 */
export async function GET(_request: Request, { params }: Ctx) {
  const { token } = await params;
  const raw = token.replace(/\.ics$/, "");
  if (!TOKEN_PATTERN.test(raw)) return new Response("Not found", { status: 404 });

  const [row] = await db
    .select({
      hawlStartDate: settings.hawlStartDate,
      hijriCalendar: settings.hijriCalendar,
      timezone: settings.timezone,
      locale: settings.locale,
    })
    .from(settings)
    .where(eq(settings.calendarTokenHash, hashFeedToken(raw)))
    .limit(1);
  if (!row) return new Response("Not found", { status: 404 });

  const calendar = parseHijriCalendar(row.hijriCalendar);
  const start = row.hawlStartDate && isIsoDay(row.hawlStartDate) ? row.hawlStartDate : null;
  const dueDay = start ? isoDay(hawlDueDate(start, calendar)) : null;
  // Once it has passed with the year still open, the next one is there too, with its reminder.
  const coming = start ? isoDay(zakatDayFrom(start, userToday(row.timezone), calendar)) : null;

  // In the account's language; a calendar app polling the feed has no cookie, so English otherwise.
  const words = appMessagesFor(isLocale(row.locale) ? row.locale : "en").calendarFile;
  return new Response(
    hawlCalendar({
      dueDay,
      later: coming && coming !== dueDay ? [coming] : [],
      calendarLabel: calendar === "umalqura" ? "Umm al-Qura" : "lunar",
      alarm: true,
      name: words.feedName,
      words,
    }),
    {
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Cache-Control": "private, max-age=3600",
        "X-Robots-Tag": "noindex",
      },
    },
  );
}
