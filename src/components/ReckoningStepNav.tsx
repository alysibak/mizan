"use client";

import Link from "next/link";
import { reckoningStep, type ReckoningStepId } from "@/lib/reckoning-path";
import { useAppText } from "@/components/AppText";
import { fmt } from "@/i18n/config";

/** Where you are in closing the year, with the way back and forward. */
export default function ReckoningStepNav({
  current,
}: {
  current: ReckoningStepId;
}) {
  const { t, intl } = useAppText();
  const k = t.closeYear;
  const { step, prev, next, index, total } = reckoningStep(current);
  const number = (n: number) => new Intl.NumberFormat(intl).format(n);

  return (
    <nav
      className="border border-mist bg-paper px-4 py-3"
      aria-label={k.navLabel}
    >
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/tools/reckoning-night"
          className="eyebrow inline-flex min-h-[44px] items-center hover:text-pine"
        >
          {k.title}
        </Link>
        <p className="text-xs text-sage nums">{fmt(k.stepOf, { n: number(index + 1), total: number(total) })}</p>
      </div>
      <p className="mt-1 font-serif text-lg text-ink">{k.steps[step.id]}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {prev ? (
          <Link href={prev.href} className="btn-ghost text-sm">
            <span aria-hidden className="inline-block rtl:-scale-x-100">←</span> {k.steps[prev.id]}
          </Link>
        ) : (
          <Link href="/tools/reckoning-night" className="btn-ghost text-sm">
            <span aria-hidden className="inline-block rtl:-scale-x-100">←</span> {k.allSteps}
          </Link>
        )}
        {next ? (
          <Link href={next.href} className="btn-primary text-sm">
            {fmt(k.next, { step: k.steps[next.id] })} <span aria-hidden className="inline-block rtl:-scale-x-100">→</span>
          </Link>
        ) : null}
      </div>
    </nav>
  );
}
