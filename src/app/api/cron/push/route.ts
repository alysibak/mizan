import { NextResponse } from "next/server";
import { eq, isNotNull, or } from "drizzle-orm";
import { db } from "@/db";
import { pushSubscriptions } from "@/db/schema";
import { cronAuthorized } from "@/lib/cron";
import { pushesDue, pushMessage } from "@/lib/push";
import { pushEnabled, sendPush } from "@/lib/web-push";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Reminders in flight at once. */
const SEND_BATCH = 20;

/**
 * Twice a day, twelve hours apart, so every phone has a run in its daytime:
 * a reminder a week before Ramadan and on each phone's zakat day, once each.
 * A phone that has turned reminders off, or whose browser dropped them, is
 * forgotten.
 */
export async function GET(request: Request) {
  if (!cronAuthorized(request)) return new Response("Not found", { status: 404 });
  if (!pushEnabled()) return NextResponse.json({ checked: 0, sent: 0, push: "off" });

  const rows = await db
    .select()
    .from(pushSubscriptions)
    .where(or(eq(pushSubscriptions.ramadan, true), isNotNull(pushSubscriptions.zakatMonth)));
  const due = pushesDue(rows, new Date());
  const byId = new Map(rows.map((row) => [row.id, row]));

  let sent = 0;
  let failed = 0;
  let gone = 0;
  for (let i = 0; i < due.length; i += SEND_BATCH) {
    await Promise.all(
      due.slice(i, i + SEND_BATCH).map(async (item) => {
        const row = byId.get(item.id);
        if (!row) return;
        const result = await sendPush(row, pushMessage(item.kind, item.locale));
        if (result === "gone") {
          gone += 1;
          await db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, row.id));
          return;
        }
        if (result === "failed") {
          failed += 1;
          return;
        }
        sent += 1;
        await db
          .update(pushSubscriptions)
          .set(
            item.kind === "ramadan"
              ? { ramadanSentFor: item.sentFor as number }
              : { zakatSentFor: item.sentFor as string },
          )
          .where(eq(pushSubscriptions.id, row.id));
      }),
    );
  }
  return NextResponse.json({ checked: rows.length, sent, failed, gone });
}
