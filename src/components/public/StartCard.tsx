"use client";

import Link from "next/link";
import { useEffect, type ReactNode } from "react";
import { IconCheckCircle } from "@/components/icons";
import type { Messages } from "@/i18n/messages/en";
import { countStep } from "@/lib/analytics";

/**
 * The home page's one door for someone new: a big Start button into the
 * guide (which opens with what to have ready), and under it "Watch how it
 * works", the guide playing itself in thirty seconds, so the way is seen
 * before it is read.
 */
export default function StartCard({ m, href, watch }: { m: Messages["landing"]["start"]; href: string; watch: ReactNode }) {
  // The first step of the journey the admin page counts.
  useEffect(() => countStep("home"), []);

  return (
    <div className="card p-5 sm:p-6">
      <Link
        href={href}
        onClick={() => countStep("typed")}
        className="btn-primary flex w-full items-center justify-center gap-3 px-6 py-4 text-center text-lg"
      >
        {m.button}
        <span aria-hidden className="inline-block rtl:-scale-x-100">→</span>
      </Link>
      <p className="mt-3 text-center text-base text-sage">{m.time}</p>
      <ul className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-pine">
        {m.promises.map((p) => (
          <li key={p} className="flex items-center gap-1.5">
            <IconCheckCircle className="h-4 w-4" />
            {p}
          </li>
        ))}
      </ul>
      {/* For someone who would rather watch than read. */}
      <div className="mt-4 flex justify-center border-t border-mist pt-4">{watch}</div>
    </div>
  );
}
