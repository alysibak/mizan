"use client";

import Link from "next/link";
import { reckoningStep, type ReckoningStepId } from "@/lib/reckoning-path";
import { useAppText } from "@/components/AppText";
import { fmt } from "@/i18n/config";
import { QUIET_LINK } from "@/components/quiet-link";

/** An arrow that points the way the language reads. */
function Arrow({ back = false }: { back?: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={"h-5 w-5 shrink-0 " + (back ? "-scale-x-100 rtl:scale-x-100" : "rtl:-scale-x-100")}
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

/**
 * The end of a step in closing the year: on to the next step, and the way
 * back. Where the page has its own main action, the next step steps back
 * to a framed button, so there is one filled button on the screen.
 */
export default function ReckoningStepNav({
  current,
  quietNext = false,
}: {
  current: ReckoningStepId;
  quietNext?: boolean;
}) {
  const { t } = useAppText();
  const k = t.closeYear;
  const { prev, next } = reckoningStep(current);

  return (
    <nav className="mt-10 border-t border-mist pt-6" aria-label={k.navLabel}>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        {next ? (
          <Link
            href={next.href}
            className={(quietNext ? "btn-ghost" : "btn-primary") + " w-full gap-2 px-6 sm:w-auto"}
          >
            {fmt(k.next, { step: k.steps[next.id] })}
            <Arrow />
          </Link>
        ) : null}
        <Link
          href={prev ? prev.href : "/tools/reckoning-night"}
          className={"gap-1.5 text-label " + QUIET_LINK}
        >
          <Arrow back />
          {prev ? k.steps[prev.id] : k.allSteps}
        </Link>
      </div>
    </nav>
  );
}
