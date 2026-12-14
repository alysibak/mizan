import Link from "next/link";
import { formatMoney } from "@/lib/money";
import type { SnapshotPayload } from "@/lib/snapshot";
import { readableDay } from "@/lib/dates";
import type { AppMessages } from "@/i18n/app/en";
import { withParts } from "@/i18n/app/formats";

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
  const money = (amount: number) => formatMoney(amount, c, intl);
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
    <section className="panel">
      <h2 className="font-serif text-xl text-ink">{w.title}</h2>
      <p className="mt-1 text-sm text-sage">
        {/* The names are the account's own words, in whatever language they were written. */}
        {withParts(w.line, {
          older: <bdi>{older.label}</bdi>,
          olderDate: readableDay(older.takenAt, dates),
          newer: <bdi>{newer.label}</bdi>,
          newerDate: readableDay(newer.takenAt, dates),
        })}
      </p>
      <dl className="mt-4 space-y-2 text-sm">
        {rows.map((row) => {
          const delta = row.next - row.prev;
          return (
            <div key={row.label} className="ledger-row">
              <dt className="text-sage">{row.label}</dt>
              {/* Two items, not one line, so right to left the change stays beside the amount. */}
              <dd className="flex items-baseline justify-end gap-3">
                <span className="nums">{money(row.next)}</span>
                <span
                  className={
                    "text-xs nums " +
                    (delta > 0 ? "text-gain" : delta < 0 ? "text-danger" : "text-sage")
                  }
                >
                  {formatMoney(delta, c, intl, { signed: true })}
                </span>
              </dd>
            </div>
          );
        })}
      </dl>
      <p className="mt-3 text-xs text-sage">
        <Link href={`/year/snapshots/${older.id}`} className="text-pine hover:underline">
          {w.openOlder}
        </Link>
        <span className="mx-2 text-sage">·</span>
        <Link href={`/year/snapshots/${newer.id}`} className="text-pine hover:underline">
          {w.openNewer}
        </Link>
      </p>
    </section>
  );
}
