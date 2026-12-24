import "server-only";
import { and, desc, eq, gte, lt } from "drizzle-orm";
import { db } from "@/db";
import { assets, figureDays, liabilities, type Settings } from "@/db/schema";
import { getUserSettings } from "./session";
import { zakatInputFrom } from "./reckoning";
import { calculateZakat, type ZakatResult } from "./zakat";
import { sumCents } from "./money";
import { userToday, userTodayIso } from "./today";
import { hawlStatus, parseHijriCalendar } from "./hijri";
import { isoDay } from "./dates";
import { holdingOf, parseHoldings, type DayTotal } from "./trend";

/**
 * The stretch the year's figures cover: this zakat year from its first day,
 * or the calendar year when no zakat day is set.
 */
export function trendWindow(
  settings: Pick<Settings, "hawlStartDate" | "timezone" | "hijriCalendar">,
  now: Date = new Date(),
): { from: string; today: string; hawl: boolean } {
  const today = userTodayIso(settings.timezone, now);
  if (!settings.hawlStartDate) return { from: `${today.slice(0, 4)}-01-01`, today, hawl: false };
  const year = hawlStatus(settings.hawlStartDate, userToday(settings.timezone, now), parseHijriCalendar(settings.hijriCalendar));
  return { from: isoDay(year.startDate), today, hawl: true };
}

/** What the figures come to today, as the day's row, with each holding behind the whole. */
export function figureDay(
  userId: string,
  settings: Pick<Settings, "currency" | "timezone">,
  holdings: readonly Parameters<typeof holdingOf>[0][],
  result: Pick<ZakatResult, "netZakatable" | "nisab">,
  now: Date = new Date(),
) {
  return {
    userId,
    day: userTodayIso(settings.timezone, now),
    currency: settings.currency,
    own: sumCents(holdings.map((h) => h.amount)),
    counted: result.netZakatable,
    nisab: result.nisab,
    holdings: JSON.stringify(holdings.map(holdingOf)),
  };
}

export type FigureDayRow = ReturnType<typeof figureDay>;

/** Keep the row as the day's, in place of any earlier one from that day. Never throws. */
export async function keepFigureDay(row: FigureDayRow): Promise<void> {
  try {
    await db
      .insert(figureDays)
      .values(row)
      .onConflictDoUpdate({
        target: [figureDays.userId, figureDays.day],
        set: { currency: row.currency, own: row.own, counted: row.counted, nisab: row.nisab, holdings: row.holdings },
      });
  } catch (error) {
    console.error("A day's figures were not kept", error);
  }
}

/**
 * After a figure, a price or the currency changes: what everything comes to
 * now, kept as today's row. Never stops the change it follows.
 */
export async function recordFigureDay(userId: string): Promise<void> {
  try {
    const [settings, assetRows, liabilityRows] = await Promise.all([
      getUserSettings(userId),
      db.select().from(assets).where(eq(assets.userId, userId)),
      db.select().from(liabilities).where(eq(liabilities.userId, userId)),
    ]);
    const result = calculateZakat(zakatInputFrom(settings, assetRows, liabilityRows));
    await keepFigureDay(figureDay(userId, settings, assetRows, result));
  } catch (error) {
    console.error("A day's figures were not kept", error);
  }
}

/** The days kept from `start` on, and the last one before it, which carries into the first. */
export async function figureDaysFrom(userId: string, start: string): Promise<DayTotal[]> {
  const pick = { day: figureDays.day, currency: figureDays.currency, own: figureDays.own, holdings: figureDays.holdings };
  try {
    const [before, within] = await Promise.all([
      db
        .select(pick)
        .from(figureDays)
        .where(and(eq(figureDays.userId, userId), lt(figureDays.day, start)))
        .orderBy(desc(figureDays.day))
        .limit(1),
      db.select(pick).from(figureDays).where(and(eq(figureDays.userId, userId), gte(figureDays.day, start))),
    ]);
    return [...before, ...within].map((r) => ({ ...r, holdings: parseHoldings(r.holdings) }));
  } catch (error) {
    // The page shows without its trend rather than not at all.
    console.error("The kept days could not be read", error);
    return [];
  }
}
