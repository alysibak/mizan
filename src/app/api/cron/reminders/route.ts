import { NextResponse } from "next/server";
import { and, eq, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { cronAuthorized } from "@/lib/cron";
import { settings, users } from "@/db/schema";
import { isLocale } from "@/i18n/config";
import { emailEnabled, emailLink, sendEmail } from "@/lib/email";
import { REMINDER_GRACE_DAYS, reminderDue, reminderEmailMessage, reminderKey } from "@/lib/email-content";
import { parseHijriCalendar, zakatDayFrom } from "@/lib/hijri";
import { addDays, isIsoDay, isoDay } from "@/lib/dates";
import { isDemoUser } from "@/lib/demo";
import { userToday } from "@/lib/today";
import { sendDeskDigests, tidyNeighbours } from "@/lib/neighbours-store";
import { dropExpired } from "@/lib/tidy";

export const dynamic = "force-dynamic";
// A large user base takes a while to go through.
export const maxDuration = 300;

/** Messages in flight at once. */
const SEND_BATCH = 10;

/**
 * Daily: email everyone who opted in, a week before their hawl day and on
 * the day, every year, whether or not they closed the last one in Mizan.
 * Vercel Cron calls it with CRON_SECRET; elsewhere, any scheduler can (see
 * .env.example). Each reminder is sent once.
 */
export async function GET(request: Request) {
  if (!cronAuthorized(request)) return new Response("Not found", { status: 404 });
  // What was only ever kept for a while goes, whether or not email is on.
  await dropExpired();
  await tidyNeighbours();
  if (!emailEnabled()) return NextResponse.json({ checked: 0, sent: 0, email: "off" });

  const rows = await db
    .select({
      userId: users.id,
      email: users.email,
      name: users.name,
      hawlStartDate: settings.hawlStartDate,
      hijriCalendar: settings.hijriCalendar,
      timezone: settings.timezone,
      reminderSentFor: settings.reminderSentFor,
      locale: settings.locale,
    })
    .from(settings)
    .innerJoin(users, eq(users.id, settings.userId))
    .where(
      and(
        eq(settings.emailReminders, true),
        isNotNull(users.emailVerifiedAt),
        isNotNull(settings.hawlStartDate),
      ),
    );

  // Work out who is due first, then send a few at a time: one slow
  // response from the provider must not use up the whole run.
  const due = rows.flatMap((row) => {
    if (!row.hawlStartDate || !isIsoDay(row.hawlStartDate) || isDemoUser(row)) return [];
    const calendar = parseHijriCalendar(row.hijriCalendar);
    const today = userToday(row.timezone);
    // From a couple of days back, for a run that was missed.
    const from = new Date(addDays(isoDay(today), -REMINDER_GRACE_DAYS));
    const dueDay = isoDay(zakatDayFrom(row.hawlStartDate, from, calendar));
    const when = reminderDue(dueDay, today);
    if (!when) return [];
    const key = reminderKey(dueDay, when.kind);
    if (row.reminderSentFor === key) return [];
    // Once the day itself has been sent, the week-ahead one never follows.
    if (when.kind === "week" && row.reminderSentFor === reminderKey(dueDay, "day")) return [];
    return [{ row, calendar, dueDay, when, key }];
  });

  let sent = 0;
  let failed = 0;
  for (let i = 0; i < due.length; i += SEND_BATCH) {
    await Promise.all(
      due.slice(i, i + SEND_BATCH).map(async ({ row, calendar, dueDay, when, key }) => {
        const ok = await sendEmail(
          reminderEmailMessage({
            to: row.email,
            name: row.name,
            dueDay,
            due: when,
            calendar,
            link: emailLink("/year"),
            locale: isLocale(row.locale) ? row.locale : "en",
          }),
        );
        if (!ok) {
          failed += 1;
          return;
        }
        sent += 1;
        await db
          .update(settings)
          .set({ reminderSentFor: key })
          .where(eq(settings.userId, row.userId));
      }),
    );
  }
  const desks = await sendDeskDigests();
  return NextResponse.json({ checked: rows.length, sent, failed, desks });
}
