import Link from "next/link";
import type { DuePhase } from "@/lib/giving-window";
import { amountParam } from "@/lib/money";
import { fmt } from "@/i18n/config";
import type { AppMessages } from "@/i18n/app/en";
import { withParts } from "@/i18n/app/formats";
import { BigFigure, Money } from "@/components/home/Money";
import { IconCheckCircle } from "@/components/icons";
import { plainMoney } from "@/components/plain-money";

const QUIET = "inline-flex min-h-[44px] items-center text-label font-semibold text-pine hover:text-ink";

/**
 * The top of This year, as Home's night panel says it but on paper: this
 * year's zakat as the big figure, the giving bar, what is given and what is
 * left, and the one thing to do about it. `notes` are the small lines under
 * the bar (which gifts count, the madhhab).
 */
export default function YearTop({
  phase,
  zakatDue,
  zakatPaid,
  outstanding,
  frozenThisCycle,
  latestSnapshotId,
  currency,
  t,
  intl,
  notes,
}: {
  phase: DuePhase;
  zakatDue: number;
  zakatPaid: number;
  outstanding: number;
  frozenThisCycle: boolean;
  latestSnapshotId: string | null;
  currency: string;
  t: AppMessages;
  intl: string;
  notes?: React.ReactNode;
}) {
  const h = t.home;
  const x = h.hero;
  // Below the minimum there is no sum to give, only the words for it.
  const counted = phase !== "below_nisab" && zakatDue > 0;
  const label = phase === "indicative" ? x.soFar : phase === "unverified" ? x.estimate : x.thisYear;
  const givenAll = counted && outstanding <= 0;
  const share = counted ? Math.min(1, Math.max(0, zakatPaid / zakatDue)) : 0;
  const amount = (n: number) => <Money amount={n} currency={currency} locale={intl} className="whitespace-nowrap font-serif font-medium text-ink" />;
  const closed = frozenThisCycle && latestSnapshotId;

  // The one thing to do, by where the year stands. Closing the year has its
  // own form further down, which is then the page's main action.
  let action: React.ReactNode = null;
  if (phase === "unverified") {
    action = (
      <Link href="/settings#metal-prices" className="btn-primary w-full sm:w-auto">
        {t.cycle.setPrices}
      </Link>
    );
  } else if (phase === "payable" && outstanding > 0) {
    action = (
      <Link href={`/giving?type=zakat&amount=${amountParam(outstanding)}`} className="btn-primary w-full sm:w-auto">
        {fmt(t.cycle.gave, { amount: plainMoney(outstanding, currency, intl) })}
      </Link>
    );
  } else if (phase === "payable" && givenAll) {
    action = closed ? (
      <Link href={`/year/snapshots/${latestSnapshotId}`} className="btn-primary w-full sm:w-auto">
        {t.cycle.nextYear}
      </Link>
    ) : (
      // What closing does, then the way down to it.
      <>
        <p className="max-w-prose text-base text-sage">{h.closeIntro}</p>
        <Link href="#freeze-year" className={QUIET + " mt-1"}>
          {t.cycle.close}
        </Link>
      </>
    );
  } else if (counted && !givenAll) {
    action = (
      <Link href="/giving?type=zakat" className="btn-ghost w-full sm:w-auto">
        {x.note}
      </Link>
    );
  }

  return (
    <header>
      <h1 className="[container-type:inline-size]">
        <span className="block text-label font-semibold text-sage">{label}</span>
        <span className="mt-1 block text-ink">
          {counted ? (
            <BigFigure amount={zakatDue} currency={currency} locale={intl} />
          ) : (
            <span className="block py-1 font-serif text-[2.25rem] font-medium leading-tight md:text-[2.75rem]">{x.nothingDue}</span>
          )}
        </span>
      </h1>

      {counted ? (
        <div className="mt-4">
          <div className="bar" aria-hidden>
            {share > 0 ? <span className="bar-fill" style={{ width: `${Math.max(share * 100, 1.5)}%` }} /> : null}
          </div>
          {givenAll ? (
            <p className="mt-2 flex items-start gap-2 text-label font-semibold text-ink">
              <IconCheckCircle className="mt-px h-5 w-5 shrink-0 text-gain" />
              {h.allGiven}
            </p>
          ) : (
            <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-label">
              {/* What is left is said once: by the figure when nothing is given
                  yet, by the button when the day has come. */}
              <p className="text-sage">{zakatPaid > 0 ? withParts(x.given, { amount: amount(zakatPaid) }) : x.noneGiven}</p>
              {zakatPaid > 0 && phase !== "payable" ? (
                <p className="font-semibold text-ink">{withParts(x.toGive, { amount: amount(outstanding) })}</p>
              ) : null}
            </div>
          )}
        </div>
      ) : null}

      {notes ? <div className="mt-2 space-y-1 text-sm text-sage">{notes}</div> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </header>
  );
}
