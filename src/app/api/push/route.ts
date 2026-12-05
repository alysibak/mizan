import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { pushSubscriptions } from "@/db/schema";
import { errorJson, readJson } from "@/lib/api";
import { readPushStop, readPushSubscribe, sentAtStart } from "@/lib/push";
import { LIMITS, overLimit, tooManyRequests } from "@/lib/rate-limit";
import { vapidKeys } from "@/lib/web-push";

export const dynamic = "force-dynamic";

/** The key a phone subscribes with, or null when reminders are off here. */
export async function GET() {
  return NextResponse.json({ key: vapidKeys()?.publicKey ?? null });
}

/**
 * Turn reminders on for this phone, or change which. No account, name or
 * amount: the phone's push address, its language and time zone, and the
 * Hijri day to remind it on.
 */
export async function POST(request: Request) {
  if (!vapidKeys()) return errorJson("Reminders are not set up here.", 404);
  if (await overLimit(request, LIMITS.push)) return tooManyRequests(LIMITS.push);
  const input = readPushSubscribe(await readJson(request, 4096));
  if (!input) return errorJson("That could not be read.", 400);
  const values = {
    p256dh: input.p256dh,
    auth: input.auth,
    locale: input.locale,
    timezone: input.timezone,
    ramadan: input.ramadan,
    zakatMonth: input.zakatDay?.month ?? null,
    zakatDay: input.zakatDay?.day ?? null,
    ...sentAtStart(input, new Date()),
  };
  await db
    .insert(pushSubscriptions)
    .values({ endpoint: input.endpoint, ...values })
    .onConflictDoUpdate({ target: pushSubscriptions.endpoint, set: values });
  return NextResponse.json({ ok: true });
}

/** Stop every reminder to this phone. */
export async function DELETE(request: Request) {
  if (await overLimit(request, LIMITS.push)) return tooManyRequests(LIMITS.push);
  const endpoint = readPushStop(await readJson(request, 2048));
  if (!endpoint) return errorJson("That could not be read.", 400);
  await db.delete(pushSubscriptions).where(eq(pushSubscriptions.endpoint, endpoint));
  return NextResponse.json({ ok: true });
}
