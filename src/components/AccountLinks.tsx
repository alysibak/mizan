"use client";

import Link from "next/link";
import { useKeptOnPhone } from "@/components/useKeptOnPhone";
import { useSignedIn } from "@/components/useSignedIn";

/**
 * The header's account links. Public pages are the same static file for
 * everyone, so this checks in the browser whether the visitor is signed in
 * and offers their ledger instead of "Sign in".
 */
export default function AccountLinks({
  signIn,
  openLedger,
  yourLedger,
}: {
  signIn: string;
  openLedger: string;
  yourLedger: string;
}) {
  const signedIn = useSignedIn();
  const kept = useKeptOnPhone();
  // Words, not buttons: the page's own action is the one button on it.
  if (signedIn) {
    return (
      <Link
        href="/dashboard"
        className="inline-flex min-h-[44px] items-center whitespace-nowrap px-1 text-label font-semibold text-pine hover:text-ink"
      >
        {yourLedger}
      </Link>
    );
  }
  // On a phone there is room for one: "Sign in" for returning visitors, or
  // "My zakat" once this phone keeps something. On a phone the Menu also
  // has "Sign in" and "Make an account", after the tools, so on a top bar
  // too narrow for it (the header's container) Sign in leaves it to the Menu.
  return (
    <>
      <Link
        href="/login"
        className={`${kept ? "hidden sm:inline-flex" : "inline-flex"} min-h-[44px] items-center whitespace-nowrap text-sage hover:text-ink [@container(max-width:19rem)]:hidden`}
      >
        {signIn}
      </Link>
      <Link
        href="/register"
        className="hidden min-h-[44px] items-center whitespace-nowrap text-label font-semibold text-pine hover:text-ink sm:inline-flex"
      >
        {openLedger}
      </Link>
    </>
  );
}
