import "server-only";
import { createHmac, randomBytes } from "crypto";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { authAttempts } from "@/db/schema";
import { dropExpired } from "@/lib/tidy";

export interface LimitRule {
  /** Separate counters per action, e.g. "register". */
  scope: string;
  /** Requests allowed per window. */
  limit: number;
  /** At most LONGEST_WINDOW_SECONDS (see tidy.ts), after which counters are dropped. */
  windowSeconds: number;
}

export const LIMITS = {
  register: { scope: "register", limit: 5, windowSeconds: 60 * 60 },
  login: { scope: "login", limit: 30, windowSeconds: 15 * 60 },
  google: { scope: "google", limit: 30, windowSeconds: 15 * 60 },
  recover: { scope: "recover", limit: 10, windowSeconds: 60 * 60 },
  // Anything that sends an email: few per hour, so nobody can use Mizan to
  // flood an inbox.
  emailLink: { scope: "email-link", limit: 5, windowSeconds: 60 * 60 },
  // Its own bucket: demo clicks must not use up anyone's sign-in attempts.
  demo: { scope: "demo", limit: 30, windowSeconds: 15 * 60 },
  // Moving to a new phone: a few copies an hour, and few enough guesses at a
  // code that finding someone else's is hopeless.
  moveSend: { scope: "move-send", limit: 10, windowSeconds: 60 * 60 },
  moveFetch: { scope: "move-fetch", limit: 20, windowSeconds: 15 * 60 },
  // "Was this easy?": a tap and a line per question, a handful of questions.
  feedback: { scope: "feedback", limit: 20, windowSeconds: 60 * 60 },
  // Journey counts: a few a visit, so a busy mosque network is never cut off.
  journey: { scope: "journey", limit: 200, windowSeconds: 15 * 60 },
  // Neighbours: a few promises an hour from one network, and enough lookups
  // for a giver checking on theirs, but too few to guess anyone else's code.
  pledge: { scope: "pledge", limit: 10, windowSeconds: 60 * 60 },
  pledgeLookup: { scope: "pledge-lookup", limit: 60, windowSeconds: 15 * 60 },
  needReport: { scope: "need-report", limit: 10, windowSeconds: 60 * 60 },
  // "Report a problem" from any page.
  problem: { scope: "problem", limit: 10, windowSeconds: 60 * 60 },
  // Reminders on a phone: turned on, changed or off a few times a visit.
  push: { scope: "push", limit: 30, windowSeconds: 60 * 60 },
} satisfies Record<string, LimitRule>;

/**
 * The caller's IP. On Vercel and behind a reverse proxy the platform sets
 * x-forwarded-for; the first entry is the client. Without a proxy the header
 * can be forged, which only lets a client spread its own attempts thinner —
 * the per-account lockout still applies.
 */
export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  return first || request.headers.get("x-real-ip")?.trim() || "unknown";
}

/**
 * There are few enough network addresses that all of them can be tried
 * against a plain hash in seconds, so theirs is keyed with something the
 * database does not hold: the token that opens a remote database, or, for one
 * kept in a file, which a single server uses, a key made as that server starts.
 */
const IP_KEY =
  process.env.DATABASE_AUTH_TOKEN?.trim() || process.env.TURSO_AUTH_TOKEN?.trim() || randomBytes(32).toString("hex");

/**
 * Count one attempt for this IP and report whether it is over the limit.
 * Fixed windows in the database: no shared cache to run, works on
 * serverless. IPs are stored only as keyed hashes.
 */
export async function overLimit(request: Request, rule: LimitRule): Promise<boolean> {
  const ipHash = createHmac("sha256", IP_KEY)
    .update(`mizan-rate:${clientIp(request)}`)
    .digest("hex")
    .slice(0, 32);
  const key = `${rule.scope}:${ipHash}`;
  const now = new Date();
  const nowIso = now.toISOString();
  const windowFloor = new Date(now.getTime() - rule.windowSeconds * 1000).toISOString();

  const [row] = await db
    .insert(authAttempts)
    .values({ key, windowStart: nowIso, count: 1 })
    .onConflictDoUpdate({
      target: authAttempts.key,
      set: {
        count: sql`CASE WHEN ${authAttempts.windowStart} < ${windowFloor} THEN 1 ELSE ${authAttempts.count} + 1 END`,
        windowStart: sql`CASE WHEN ${authAttempts.windowStart} < ${windowFloor} THEN ${nowIso} ELSE ${authAttempts.windowStart} END`,
      },
    })
    .returning({ count: authAttempts.count });

  if (Math.random() < 0.05) await dropExpired(now);

  return (row?.count ?? 0) > rule.limit;
}

export function tooManyRequests(rule: LimitRule) {
  const minutes = Math.ceil(rule.windowSeconds / 60);
  return Response.json(
    { error: `Too many attempts from this network. Try again in ${minutes} minutes.` },
    { status: 429, headers: { "Retry-After": String(rule.windowSeconds) } },
  );
}
