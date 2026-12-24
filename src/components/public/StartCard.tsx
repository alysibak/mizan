"use client";

import Link from "next/link";
import { useEffect, type ReactNode } from "react";
import { IconArrow } from "@/components/icons";
import type { Messages } from "@/i18n/messages/en";
import { countStep } from "@/lib/analytics";

/**
 * The home page's one door for someone new: how long it takes, the Start
 * button into the guide (which opens with what to have ready), one quiet
 * line on cost and privacy, and "Watch how it works", the guide playing
 * itself in thirty seconds, for anyone who would rather see it than read.
 */
export default function StartCard({ m, href, watch }: { m: Messages["landing"]["start"]; href: string; watch: ReactNode }) {
  // The first step of the journey the admin page counts.
  useEffect(() => countStep("home"), []);

  return (
    <div>
      <p className="max-w-md text-lg leading-snug text-sage">{m.time}</p>
      <Link
        href={href}
        onClick={() => countStep("typed")}
        className="btn-primary mt-6 flex w-full justify-between gap-4 px-6 text-lg sm:inline-flex sm:w-auto sm:min-w-[22rem] md:min-h-[56px]"
      >
        {m.button}
        <IconArrow className="h-5 w-5 shrink-0" />
      </Link>
      <p className="mt-3 max-w-md text-sm text-sage">{m.privacy}</p>
      {/* For someone who would rather watch than read. */}
      <div className="mt-5">{watch}</div>
    </div>
  );
}
