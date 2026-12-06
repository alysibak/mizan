"use client";

import Link from "next/link";
import { IconAddPhone, IconArrow } from "@/components/icons";
import { useHydrated } from "@/lib/client-store";
import { isStandalone } from "@/lib/device";

/** "Put Mizan on your phone", unless this already is Mizan opened from the home screen. */
export default function PhoneLink({
  href,
  label,
  body,
  className = "",
}: {
  href: string;
  label: string;
  body: string;
  className?: string;
}) {
  const hydrated = useHydrated();
  if (hydrated && isStandalone()) return null;
  return (
    <Link href={href} className={"card flex items-center gap-4 px-4 py-3 transition hover:border-pine " + className}>
      <span
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-pine/30 bg-pine/5 text-pine"
        aria-hidden
      >
        <IconAddPhone className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-medium leading-snug text-ink">{label}</span>
        <span className="mt-0.5 block text-sm leading-snug text-sage">{body}</span>
      </span>
      <IconArrow className="h-5 w-5 shrink-0 text-pine" />
    </Link>
  );
}
