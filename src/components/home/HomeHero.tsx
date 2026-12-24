import Link from "next/link";
import type { DuePhase } from "@/lib/giving-window";
import type { HawlStatus, HijriCalendar } from "@/lib/hijri";
import { amountParam } from "@/lib/money";
import { phoneReminder } from "@/lib/phone-reminder";
import type { Locale } from "@/i18n/config";
import { fmt } from "@/i18n/config";
import type { AppMessages } from "@/i18n/app/en";
import { withParts } from "@/i18n/app/formats";
import HawlCalendarLink from "@/components/HawlCalendarLink";
import { IconCheckCircle } from "@/components/icons";
import { BigFigure, Money } from "./Money";
import YearLine from "./YearLine";
import { plainMoney } from "@/components/plain-money";

/** A light button on the night panel: the panel's one action. */
const ACTION =
  "inline-flex min-h-[48px] items-center justify-center gap-2 rounded-control bg-nightInk px-5 text-center text-base font-semibold text-night transition-colors [overflow-wrap:anywhere] hover:bg-white";

/**
 * The top of Home, on the one night panel: this year's zakat in gold, what is
 * given against it, the one thing to do about it, and where the year stands.
 */
export default function HomeHero({
  phase,
  zakatDue,
  zakatPaid,
  outstanding,
  hawl,
  calendar,
  today,
  frozenThisCycle,
  latestSnapshotId,
  currency,
  locale,
  t,
  intl,
  dates,
}: {
  phase: DuePhase;
  zakatDue: number;
  zakatPaid: number;
  outstanding: number;
  hawl: HawlStatus | null;
  calendar: HijriCalendar;
  today: Date;
  frozenThisCycle: boolean;
  latestSnapshotId: string | null;
  currency: string;
  locale: Locale;
  t: AppMessages;
  intl: string;
  dates: string;
}) {
  const h = t.home;
  const x = h.hero;
  // Below the minimum there is no sum to give, only the words for it.
  const counted = phase !== "below_nisab" && zakatDue > 0;
  const label =
    phase === "indicative" ? x.soFar : phase === "unverified" ? x.estimate : x.thisYear;
  const givenAll = counted && outstanding <= 0;
  const share = counted ? Math.min(1, Math.max(0, zakatPaid / zakatDue)) : 0;
  const amount = (n: number) => <Money amount={n} currency={currency} locale={intl} quiet="text-nightSage" className="font-serif text-nightInk" />;

  // The panel's one action, by where the year stands.
  let action: React.ReactNode = null;
  if (phase === "payable" && outstanding > 0) {
    action = (
      <Link href={`/giving?type=zakat&amount=${amountParam(outstanding)}`} className={ACTION}>
        {fmt(t.cycle.gave, { amount: plainMoney(outstanding, currency, intl) })}
      </Link>
    );
  } else if (phase === "payable" && givenAll) {
    action = (
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
        {frozenThisCycle && latestSnapshotId ? (
          <Link href={`/year/snapshots/${latestSnapshotId}`} className={ACTION}>
            {t.cycle.nextYear}
          </Link>
        ) : (
          <Link href="/year#freeze-year" className={ACTION}>
            {t.cycle.close}
          </Link>
        )}
        <Link href="/statement" className="inline-flex min-h-[44px] items-center text-label font-semibold text-pine hover:text-nightInk">
          {t.cycle.print}
        </Link>
      </div>
    );
  } else if (counted && !givenAll) {
    action = (
      <Link href="/giving?type=zakat" className={ACTION}>
        {x.note}
      </Link>
    );
  }

  return (
    <div className="hero">
      <h1>
        <span className="block text-label font-semibold text-nightSage">{label}</span>
        <span className="mt-2 block text-gold">
          {counted ? (
            <BigFigure amount={zakatDue} currency={currency} locale={intl} />
          ) : (
            <span className="block py-1 font-serif text-[2.25rem] font-medium leading-tight md:text-[2.75rem]">{x.nothingDue}</span>
          )}
        </span>
      </h1>

      {counted ? (
        <div className="mt-3.5">
          <div className="bar" aria-hidden>
            {share > 0 ? <span className="bar-fill" style={{ width: `${Math.max(share * 100, 1.5)}%` }} /> : null}
          </div>
          {givenAll ? (
            <>
              <p className="mt-2 flex items-start gap-2 text-label font-semibold text-nightInk">
                <IconCheckCircle className="mt-px h-5 w-5 shrink-0 text-gold" />
                {h.allGiven}
              </p>
              {/* What closing does, before the button that does it. */}
              {phase === "payable" && !(frozenThisCycle && latestSnapshotId) ? (
                <p className="mt-1 ps-7 text-sm text-nightSage">{h.closeIntro}</p>
              ) : null}
            </>
          ) : (
            <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-label">
              {/* What is left is said once: by the figure above when nothing is
                  given yet, by the button when the day has come. */}
              <p className="text-nightSage">
                {zakatPaid > 0 ? withParts(x.given, { amount: amount(zakatPaid) }) : x.noneGiven}
              </p>
              {zakatPaid > 0 && phase !== "payable" ? (
                <p className="font-semibold text-nightInk">{withParts(x.toGive, { amount: amount(outstanding) })}</p>
              ) : null}
            </div>
          )}
        </div>
      ) : null}

      {action ? <div className="mt-5">{action}</div> : null}

      <div className="mt-5 border-t border-white/15 pt-4">
        {hawl ? (
          <>
            <YearLine hawl={hawl} calendar={calendar} t={t} intl={intl} dates={dates} />
            <div className="mt-1">
              <HawlCalendarLink
                dueDate={hawl.dueDate.toISOString().slice(0, 10)}
                className="inline-flex min-h-[44px] items-center text-label font-semibold text-pine underline decoration-1 underline-offset-[0.25em] hover:text-nightInk"
                {...phoneReminder(hawl.dueDate, today, locale)}
              />
            </div>
          </>
        ) : (
          <div>
            <p className="text-label font-semibold text-ink">{x.noDay}</p>
            <p className="mt-0.5 text-sm text-sage">{h.dueAfterYear}</p>
            <Link href="/settings#zakat-day" className="mt-1 inline-flex min-h-[44px] items-center text-label font-semibold text-pine underline decoration-1 underline-offset-[0.25em] hover:text-nightInk">
              {h.setDay}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
