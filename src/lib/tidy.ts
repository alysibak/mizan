import "server-only";
import { lt } from "drizzle-orm";
import { db } from "@/db";
import { authAttempts, phoneMoves } from "@/db/schema";

/** No limit in `rate-limit.ts` looks further back than this, so an older counter is of no more use. */
export const LONGEST_WINDOW_SECONDS = 60 * 60;

/**
 * Drop what has had its time: a sealed copy that no new phone came for, and
 * the counts of requests per network. The daily job calls this, so that
 * neither outlasts a day however quiet the site is, as the privacy page says;
 * so do a few requests in a hundred, for a server without a daily job.
 */
export async function dropExpired(now = new Date()): Promise<void> {
  const windowStart = new Date(now.getTime() - LONGEST_WINDOW_SECONDS * 1000).toISOString();
  await db.batch([
    db.delete(phoneMoves).where(lt(phoneMoves.expiresAt, now.toISOString())),
    db.delete(authAttempts).where(lt(authAttempts.windowStart, windowStart)),
  ]);
}
