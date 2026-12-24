import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomUUID } from "crypto";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { sessions, settings, users, type User } from "@/db/schema";
import { createSession, purgeExpiredSessions } from "@/lib/auth";
import { isDemoUser } from "@/lib/demo";
import {
  GOOGLE_COOKIE,
  exchangeCode,
  existingAccountStep,
  googleConfig,
  linkedAccountStep,
  readIdToken,
  type GoogleIdentity,
  type GoogleStart,
} from "@/lib/google";
import { addToJourney } from "@/lib/journey-store";
import { createToken, revokeAllTokens } from "@/lib/one-time-tokens";
import { LIMITS, overLimit } from "@/lib/rate-limit";
import { safeNextPath } from "@/lib/redirect";
import { siteUrl } from "@/lib/site";
import { DEFAULT_SETTINGS } from "@/lib/session";
import { deviceLocale } from "@/lib/account-locale";
import { CHALLENGE_MINUTES } from "@/lib/totp";

function readStart(raw: string | undefined): GoogleStart | null {
  if (!raw) return null;
  try {
    const s = JSON.parse(raw) as Partial<GoogleStart>;
    return typeof s.state === "string" && typeof s.nonce === "string" && typeof s.verifier === "string"
      ? { state: s.state, nonce: s.nonce, verifier: s.verifier, next: typeof s.next === "string" ? s.next : "" }
      : null;
  } catch {
    return null;
  }
}

/** Where a claimed account lands: Settings says what was turned off. */
const CLAIMED = "/settings?google=claimed#account";

interface Found {
  user: User;
  isNew: boolean;
  /** An account whose address was never confirmed, now this person's alone. */
  claimed?: boolean;
}

/**
 * Google has just confirmed an address the account never confirmed, or did so
 * before links were dated, so the account is this person's (see
 * existingAccountStep and linkedAccountStep). Whoever made it loses every way
 * back in: the password, the recovery code, every session, any emailed link or
 * half-finished sign-in, and the calendar link. Only if the account is still as
 * it was read: if the address was confirmed or two-step sign-in turned on
 * meanwhile, nothing changes and this sign-in fails, so the next try takes the
 * right step.
 */
async function claim(account: User, sub: string): Promise<User> {
  const now = new Date().toISOString();
  const [claimed] = await db
    .update(users)
    .set({
      googleSub: sub,
      googleLinkedAt: now,
      emailVerifiedAt: now,
      passwordHash: "",
      recoveryCodeHash: null,
      totpPendingSecret: null,
      totpLastStep: null,
      failedLoginCount: 0,
      lockedUntil: null,
    })
    .where(
      and(
        eq(users.id, account.id),
        account.googleSub
          ? and(eq(users.googleSub, account.googleSub), isNull(users.googleLinkedAt))
          : and(isNull(users.googleSub), isNull(users.emailVerifiedAt)),
        isNull(users.totpSecret),
      ),
    )
    .returning();
  if (!claimed) throw new Error("The account changed during this sign-in");
  await db.batch([
    db.delete(sessions).where(eq(sessions.userId, account.id)),
    revokeAllTokens(account.id),
    db.update(settings).set({ calendarTokenHash: null }).where(eq(settings.userId, account.id)),
  ]);
  return claimed;
}

/**
 * The account for this Google sign-in: the one already linked to it, as
 * linkedAccountStep decides; else the one with the same email, as
 * existingAccountStep decides; else a new one with no password. "taken" when
 * the email belongs to an account linked to a different Google account, or to
 * the demo.
 */
async function accountFor(who: GoogleIdentity): Promise<Found | "taken"> {
  const [linked] = await db.select().from(users).where(eq(users.googleSub, who.sub)).limit(1);
  if (linked) {
    return linkedAccountStep(linked) === "claim"
      ? { user: await claim(linked, who.sub), isNew: false, claimed: true }
      : { user: linked, isNew: false };
  }

  const [byEmail] = await db.select().from(users).where(eq(users.email, who.email)).limit(1);
  if (byEmail) {
    switch (existingAccountStep(byEmail, { demo: isDemoUser(byEmail) })) {
      case "refuse":
        return "taken";
      case "code":
        // Nothing changes: the code from the authenticator app decides.
        return { user: byEmail, isNew: false };
      case "link": {
        const link = { googleSub: who.sub, googleLinkedAt: new Date().toISOString() };
        await db.update(users).set(link).where(eq(users.id, byEmail.id));
        return { user: { ...byEmail, ...link }, isNew: false };
      }
      case "claim":
        return { user: await claim(byEmail, who.sub), isNew: false, claimed: true };
    }
  }

  const now = new Date().toISOString();
  const userId = randomUUID();
  // User and settings land together or not at all. A race with another
  // first sign-in fails on the unique email and is sent back to try again.
  await db.batch([
    db.insert(users).values({
      id: userId,
      email: who.email,
      name: who.name,
      passwordHash: "",
      googleSub: who.sub,
      googleLinkedAt: now,
      emailVerifiedAt: now,
      lastLoginAt: now,
    }),
    db.insert(settings).values({ userId, ...DEFAULT_SETTINGS, setupComplete: false, locale: await deviceLocale() }),
  ]);
  const [created] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!created) throw new Error("The new account could not be read back");
  return { user: created, isNew: true };
}

/** Google sends the person back here with a code, or with an error. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  // Google came back to the address in redirectUri(); stay on it.
  const site = siteUrl();
  const store = await cookies();
  const start = readStart(store.get(GOOGLE_COOKIE)?.value);
  store.delete({ name: GOOGLE_COOKIE, path: "/api/auth/google" });

  const back = (why: string) => NextResponse.redirect(new URL(`/login?google=${why}`, site));
  const config = googleConfig();
  if (!config) return NextResponse.redirect(new URL("/login", site));
  // Pressing "Cancel" on Google's page is not a failure: just back to sign-in.
  if (url.searchParams.get("error")) return NextResponse.redirect(new URL("/login", site));
  if (await overLimit(request, LIMITS.google)) return back("busy");

  const code = url.searchParams.get("code");
  if (!start || !code || url.searchParams.get("state") !== start.state) return back("failed");

  const idToken = await exchangeCode(code, start);
  const who = idToken ? readIdToken(idToken, { clientId: config.clientId, nonce: start.nonce }) : null;
  if (!who) return back("failed");

  let found: Found | "taken";
  try {
    found = await accountFor(who);
  } catch {
    return back("failed");
  }
  if (found === "taken") return back("taken");
  const { user, isNew, claimed = false } = found;
  if (isNew) await addToJourney("signup").catch(() => {});
  const next = claimed ? CLAIMED : safeNextPath(start.next, isNew ? "/begin" : "/dashboard");

  // Google stands in for the password, not for the authenticator app. (A
  // claimed account has no two-step sign-in, so it never stops here.)
  if (user.totpSecret) {
    const ticket = await createToken(user.id, "login", CHALLENGE_MINUTES, { replace: false });
    const to = new URL("/login", site);
    to.searchParams.set("ticket", ticket);
    if (start.next) to.searchParams.set("next", start.next);
    return NextResponse.redirect(to);
  }

  if (!isNew) {
    await db
      .update(users)
      .set({ lastLoginAt: new Date().toISOString(), failedLoginCount: 0, lockedUntil: null })
      .where(eq(users.id, user.id));
  }
  await purgeExpiredSessions();
  await createSession(user.id);
  return NextResponse.redirect(new URL(next, site));
}
