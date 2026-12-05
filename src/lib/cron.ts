import "server-only";
import { timingSafeEqual } from "crypto";

/**
 * A scheduled job's call: Vercel Cron sends CRON_SECRET as a bearer token,
 * and so can any other scheduler (see .env.example). Without the secret set,
 * no call is.
 */
export function cronAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
