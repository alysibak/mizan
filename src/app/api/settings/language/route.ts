import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { LOCALES } from "@/i18n/config";
import { errorJson, readJson, writableUser } from "@/lib/api";
import { firstIssue } from "@/lib/validation";

const bodySchema = z.object({ locale: z.enum(LOCALES) });

/** The account's language, chosen in Settings: every account page, on every device. */
export async function POST(request: Request) {
  const { user, response } = await writableUser();
  if (response) return response;
  const parsed = bodySchema.safeParse(await readJson(request));
  if (!parsed.success) return errorJson(firstIssue(parsed.error), 400);
  await db.update(settings).set({ locale: parsed.data.locale }).where(eq(settings.userId, user.id));
  return NextResponse.json({ ok: true });
}
