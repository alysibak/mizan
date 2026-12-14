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
  if (signedIn) {
    return (
      <Link href="/dashboard" className="btn-primary whitespace-nowrap px-3 sm:px-4">
        {yourLedger}
      </Link>
    );
  }
  // On a phone there is room for one: "Sign in" for returning visitors, or
  // "My zakat" once this phone keeps something. On a phone the Menu also
  // has "Sign in" and "Make an account", after the tools.
  return (
    <>
      <Link
        href="/login"
        className={`${kept ? "hidden sm:inline-flex" : "inline-flex"} min-h-[44px] items-center whitespace-nowrap text-sage hover:text-ink`}
      >
        {signIn}
      </Link>
      <Link href="/register" className="btn-primary hidden whitespace-nowrap sm:inline-flex">
        {openLedger}
      </Link>
    </>
  );
}
