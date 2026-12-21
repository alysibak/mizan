import "server-only";
import type { User } from "@/db/schema";
import { emailEnabled } from "@/lib/email";
import { googleEnabled } from "@/lib/google";

type Who = Pick<User, "email" | "emailVerifiedAt"> | null | undefined;

/** The addresses in ADMIN_EMAIL (comma-separated for more than one). */
function listed(user: Who): user is Pick<User, "email" | "emailVerifiedAt"> {
  if (!user?.email) return false;
  const allowed = (process.env.ADMIN_EMAIL ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return allowed.includes(user.email.trim().toLowerCase());
}

/** Whether this server can confirm an address: by an emailed link, or by Google sign-in. */
export function addressesCanBeConfirmed(): boolean {
  return emailEnabled() || googleEnabled();
}

/**
 * Admin access: an address in ADMIN_EMAIL, and confirmed. The address alone
 * would let anyone who opened an account with it, before its owner did, read
 * the admin pages. Where this server cannot confirm an address at all (no
 * email and no Google sign-in), the address alone still counts: asking for
 * what cannot be done would only lock the owner out.
 */
export function isAdmin(user: Who): boolean {
  if (!listed(user)) return false;
  return Boolean(user.emailVerifiedAt) || !addressesCanBeConfirmed();
}

/**
 * An admin address that is not confirmed yet, on a server that can confirm
 * it: the admin pages ask for that first, instead of turning the owner away.
 */
export function adminToConfirm(user: Who): boolean {
  return listed(user) && !user.emailVerifiedAt && addressesCanBeConfirmed();
}
