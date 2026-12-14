import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { consumeToken } from "@/lib/one-time-tokens";
import { firstIssue, verifyEmailSchema } from "@/lib/validation";
import { errorJson, readJson } from "@/lib/api";
import { LIMITS, overLimit, tooManyRequests } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/**
 * Confirm an account's address, from the button on `/confirm-email`.
 *
 * Opening the emailed link uses nothing up: mail scanners open every link,
 * and one that confirmed on opening would confirm an address for whoever
 * asked for the link. Google sign-in trusts "confirmed" to mean the owner of
 * the address said yes.
 */
export async function POST(request: Request) {
  if (await overLimit(request, LIMITS.recover)) return tooManyRequests(LIMITS.recover);
  const parsed = verifyEmailSchema.safeParse(await readJson(request));
  if (!parsed.success) return errorJson(firstIssue(parsed.error), 400);
  const userId = await consumeToken(parsed.data.token, "verify");
  if (!userId) {
    return errorJson("This link has expired or was already used. Ask for a new one.", 400);
  }
  await db
    .update(users)
    .set({ emailVerifiedAt: new Date().toISOString() })
    .where(eq(users.id, userId));
  return NextResponse.json({ ok: true });
}

/** A link sent before the page existed: open the page, using nothing up. */
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  // A relative Location stays on whatever host the visitor is on.
  return new Response(null, {
    status: 303,
    headers: { Location: `/confirm-email?token=${encodeURIComponent(token)}` },
  });
}
