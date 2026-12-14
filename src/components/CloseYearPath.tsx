import Link from "next/link";
import { amountParam, formatMoney } from "@/lib/money";
import { fmt } from "@/i18n/config";
import type { AppMessages } from "@/i18n/app/en";

export type CloseYearStep = "pay" | "freeze" | "roll" | "statement";

/** The steps in order, each with its word in `t.year.steps`. */
const STEPS = [
  { id: "pay", word: "give" },
  { id: "freeze", word: "close" },
  { id: "statement", word: "print" },
] as const;

/**
 * Closing a year in order: give what is left, close the year (a copy is kept
 * and the next year's count starts), print if wanted.
 */
export default function CloseYearPath({
  current,
  currency,
  outstanding = 0,
  latestSnapshotId = null,
  compact = false,
  t,
  intl,
}: {
  current: CloseYearStep;
  currency: string;
  outstanding?: number;
  latestSnapshotId?: string | null;
  compact?: boolean;
  t: AppMessages;
  intl: string;
}) {
  // Starting next year's count is part of closing it.
  const idx = STEPS.findIndex((s) => s.id === (current === "roll" ? "freeze" : current));
  const gave = fmt(t.cycle.gave, { amount: formatMoney(outstanding, currency, intl) });

  return (
    <div className={compact ? "" : "mt-4"}>
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-sage">
        {STEPS.map((s, i) => {
          const active = i === idx;
          const done = i < idx;
          return (
            <li key={s.id} className="flex items-center gap-2">
              {/* Points the way the language reads. */}
              {i > 0 ? <span className="inline-block text-sage rtl:-scale-x-100" aria-hidden>→</span> : null}
              <span
                className={
                  active
                    ? "font-medium text-pine"
                    : done
                      ? "text-ink"
                      : "text-sage"
                }
              >
                {t.year.steps[s.word]}
              </span>
            </li>
          );
        })}
      </ol>
      <div className="mt-3 flex flex-wrap gap-3">
        {current === "pay" && outstanding > 0 ? (
          <Link
            href={`/giving?type=zakat&amount=${amountParam(outstanding)}`}
            className="btn-primary"
          >
            {gave}
          </Link>
        ) : null}
        {current === "pay" && outstanding <= 0 ? (
          <Link href="/year#freeze-year" className="btn-primary">
            {t.cycle.close}
          </Link>
        ) : null}
        {current === "freeze" ? (
          <>
            {outstanding > 0 ? (
              <Link
                href={`/giving?type=zakat&amount=${amountParam(outstanding)}`}
                className="btn-primary"
              >
                {gave}
              </Link>
            ) : null}
            {latestSnapshotId ? (
              <Link
                href={`/year/snapshots/${latestSnapshotId}`}
                className="btn-ghost"
              >
                {t.year.openLastCopy}
              </Link>
            ) : null}
          </>
        ) : null}
        {current === "roll" && latestSnapshotId ? (
          <Link
            href={`/year/snapshots/${latestSnapshotId}`}
            className="btn-primary"
          >
            {t.cycle.nextYear}
          </Link>
        ) : null}
        {current === "roll" && !latestSnapshotId ? (
          <Link href="/year#freeze-year" className="btn-primary">
            {t.year.closeFirst}
          </Link>
        ) : null}
        {current === "statement" ? (
          <Link href="/statement" className="btn-primary">
            {t.cycle.print}
          </Link>
        ) : null}
      </div>
    </div>
  );
}
