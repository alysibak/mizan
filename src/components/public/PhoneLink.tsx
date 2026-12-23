"use client";

import Link from "next/link";
import { IconAddPhone, IconArrow } from "@/components/icons";
import { useHydrated } from "@/lib/client-store";
import { isStandalone } from "@/lib/device";

/**
 * "Put Mizan on your phone" as a line of the register, unless this already
 * is Mizan opened from the home screen.
 */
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
    <Link href={href} className={"group row " + className}>
      <IconAddPhone className="h-6 w-6 text-sage" />
      <span className="min-w-0">
        <span className="row-title group-hover:text-pine">{label}</span>
        <span className="mt-0.5 block text-sm leading-snug text-sage">{body}</span>
      </span>
      <IconArrow className="h-5 w-5 text-pine" />
    </Link>
  );
}
