"use client";

import Link from "next/link";
import { amountParam } from "@/lib/money";
import type { DuePhase } from "@/lib/giving-window";
import { fmt } from "@/i18n/config";
import { useAppText } from "@/components/AppText";
import { plainMoney } from "@/components/plain-money";

/**
 * One way to finish a year everywhere: give, close the year, print if wanted.
 */
export default function CycleActions({
  currency,
  outstanding,
  phase,
  compact = false,
  latestSnapshotId = null,
  frozenThisCycle = false,
}: {
  currency: string;
  outstanding: number;
  phase: DuePhase;
  compact?: boolean;
  latestSnapshotId?: string | null;
  /** True when a snapshot already exists for this payment window. */
  frozenThisCycle?: boolean;
}) {
  const { t, intl } = useAppText();
  if (phase === "below_nisab") return null;

  const wrap = compact ? "flex flex-wrap gap-3" : "mt-4 flex flex-wrap gap-3";

  if (phase === "unverified") {
    return (
      <div className={wrap}>
        <Link href="/settings#metal-prices" className="btn-primary">
          {t.cycle.setPrices}
        </Link>
      </div>
    );
  }

  if (phase === "indicative") {
    return (
      <div className={wrap}>
        <Link href="/year" className="btn-primary">
          {t.cycle.seeYear}
        </Link>
      </div>
    );
  }

  if (outstanding > 0) {
    return (
      <div className={wrap}>
        <Link
          href={`/giving?type=zakat&amount=${amountParam(outstanding)}`}
          className="btn-primary"
        >
          {fmt(t.cycle.gave, { amount: plainMoney(outstanding, currency, intl) })}
        </Link>
      </div>
    );
  }

  if (frozenThisCycle && latestSnapshotId) {
    return (
      <div className={wrap}>
        <Link
          href={`/year/snapshots/${latestSnapshotId}`}
          className="btn-primary"
        >
          {t.cycle.nextYear}
        </Link>
        <Link href="/statement" className="btn-ghost">
          {t.cycle.print}
        </Link>
      </div>
    );
  }

  return (
    <div className={wrap}>
      <Link href="/year#freeze-year" className="btn-primary">
        {t.cycle.close}
      </Link>
      <Link href="/statement" className="btn-ghost">
        {t.cycle.print}
      </Link>
    </div>
  );
}
