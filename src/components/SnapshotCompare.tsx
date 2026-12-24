import Link from "next/link";

import type { SnapshotPayload } from "@/lib/snapshot";
import { readableDay } from "@/lib/dates";
import type { AppMessages } from "@/i18n/app/en";
import { withParts } from "@/i18n/app/formats";
import { plainMoney } from "@/components/plain-money";

type Freeze = {
  id: string;
  label: string;
  takenAt: string;
  payload: SnapshotPayload | null;
};

/** The last two kept years side by side, in the account's language. */
export default function SnapshotCompare({
  freezes,
  t,
  intl,
  dates,
}: {
  freezes: Freeze[];
  t: AppMessages;
  intl: string;
  dates: string;
}) {
  if (freezes.length < 2) return null;
  const newer = freezes[0];
  const older = freezes[1];
  const a = newer.payload;
  const b = older.payload;
  if (!a || !b) return null;
  // Differences across currencies would be meaningless.
  if (a.settings.currency !== b.settings.currency) return null;

  const c = a.settings.currency;
  const w = t.year.compare;
  const money = (amount: number) => plainMoney(amount, c, intl);
  const rows = [
    {
      label: w.counted,
      next: a.result.netZakatable,
      prev: b.result.netZakatable,
    },
    {
      label: w.zakat,
      next: a.result.zakatDue,
      prev: b.result.zakatDue,
    },
    {
      label: w.given,
      next: a.givingYtd.zakat,
      prev: b.givingYtd.zakat,
    },
  ];

  return (
    <section aria-labelledby="compare-title" className="mt-8">
      <h3 id="compare-title" className="px-4 text-label font-semibold text-sage sm:px-5">
        {w.title}
      </h3>
      <p className="mt-1 px-4 text-sm text-sage sm:px-5">
        {/* The names are the account's own words, in whatever language they were written. */}
        {withParts(w.line, {
          older: <bdi>{older.label}</bdi>,
          olderDate: readableDay(older.takenAt, dates),
          newer: <bdi>{newer.label}</bdi>,
          newerDate: readableDay(newer.takenAt, dates),
        })}
      </p>
      <dl className="mt-2 border-t border-mist">
        {rows.map((row) => {
          const delta = row.next - row.prev;
          return (
            <div key={row.label} className="flex flex-wrap items-baseline justify-between gap-x-4 border-b border-mist px-4 py-3 sm:px-5">
              <dt className="text-base text-ink">{row.label}</dt>
              {/* Two items, not one line, so right to left the change stays beside the amount. */}
              <dd className="ms-auto flex items-baseline justify-end gap-3">
                <span className="whitespace-nowrap font-serif text-lg font-medium text-ink nums">{money(row.next)}</span>
                <span
                  className={
                    "whitespace-nowrap text-sm nums " + (delta > 0 ? "text-gain" : delta < 0 ? "text-danger" : "text-sage")
                  }
                >
                  {plainMoney(delta, c, intl, { signed: true })}
                </span>
              </dd>
            </div>
          );
        })}
      </dl>
      <div className="mt-1 flex flex-wrap gap-x-6 px-4 sm:px-5">
        <Link href={`/year/snapshots/${older.id}`} className="inline-flex min-h-[44px] items-center text-sm font-semibold text-pine hover:text-ink">
          {w.openOlder}
        </Link>
        <Link href={`/year/snapshots/${newer.id}`} className="inline-flex min-h-[44px] items-center text-sm font-semibold text-pine hover:text-ink">
          {w.openNewer}
        </Link>
      </div>
    </section>
  );
}
