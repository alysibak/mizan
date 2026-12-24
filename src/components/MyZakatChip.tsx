"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useKeptOnPhone } from "@/components/useKeptOnPhone";
import { useSignedIn } from "@/components/useSignedIn";

/**
 * "My zakat" in the top bar, only once this phone has kept something: a
 * first-time visitor has nothing there yet, and one fewer thing to read.
 * Signed in, a phone shows "My account" in its place.
 */
export default function MyZakatChip({ href = "/my", label = "My zakat" }: { href?: string; label?: string }) {
  const kept = useKeptOnPhone();
  const signedIn = useSignedIn();
  const here = usePathname() === href;
  if (!kept) return null;
  return (
    <Link
      href={href}
      aria-current={here ? "page" : undefined}
      // On the narrowest top bar (the header's container) it leaves My zakat to the Menu, which has it.
      className={`${signedIn ? "hidden sm:inline-flex" : "inline-flex"} min-h-[44px] items-center whitespace-nowrap px-1 text-sm font-medium text-pine hover:text-ink [@container(max-width:13rem)]:hidden ${here ? "underline decoration-2 underline-offset-8" : ""}`}
    >
      {label}
    </Link>
  );
}
