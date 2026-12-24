import Link from "next/link";
import type { DuePhase, PaymentWindow } from "@/lib/giving-window";
import type { AppMessages } from "@/i18n/app/en";
import { windowDetail, withParts } from "@/i18n/app/formats";
import { BigFigure, Money } from "@/components/home/Money";

/**
 * The top of Give, on paper: what is left of this year's zakat as the big
 * figure, the same giving bar as Home's, and what is given of the whole.
 * `children` is the page's action beside the figure on wide screens.
 */
export default function ToGive({
  phase,
  zakatDue,
  zakatPaid,
  outstanding,
  window,
  canClose,
  currency,
  t,
  intl,
  dates,
  children,
}: {
  phase: DuePhase;
  zakatDue: number;
  zakatPaid: number;
  outstanding: number;
  window: PaymentWindow;
  /** All is given, the day has come, and the year is not closed yet. */
  canClose: boolean;
  currency: string;
  t: AppMessages;
  intl: string;
  dates: string;
  children?: React.ReactNode;
}) {
  const g = t.give;
  const x = t.home.hero;
  // Below the minimum there is no sum to give, only the words for it.
  const counted = phase !== "below_nisab" && zakatDue > 0;
  const givenAll = counted && outstanding <= 0;
  const share = counted ? Math.min(1, Math.max(0, zakatPaid / zakatDue)) : 0;
  const label = phase === "indicative" ? g.toGiveSoFar : phase === "unverified" ? g.toGiveEstimate : g.toGive;
  const amount = (n: number) => <Money amount={n} currency={currency} locale={intl} className="whitespace-nowrap font-serif font-medium text-ink" />;
  // Given in full, the whole is not said twice.
  const given =
    zakatPaid <= 0
      ? x.noneGiven
      : givenAll && zakatPaid <= zakatDue + 0.005
        ? withParts(x.given, { amount: amount(zakatPaid) })
        : withParts(g.givenOf, { given: amount(zakatPaid), due: amount(zakatDue) });

  return (
    <header>
      <div className="md:flex md:items-end md:justify-between md:gap-8">
        <h1 className="min-w-0 flex-1 [container-type:inline-size]">
          <span className="block text-label font-semibold text-sage">{label}</span>
          <span className="mt-1 block text-ink">
            {counted && !givenAll ? (
              <BigFigure amount={outstanding} currency={currency} locale={intl} />
            ) : (
              <span className="block py-1 font-serif text-[2.25rem] font-medium leading-tight md:text-[2.75rem]">
                {givenAll ? t.year.allGiven : x.nothingDue}
              </span>
            )}
          </span>
        </h1>
        {children ? <div className="hidden shrink-0 pb-1 md:block">{children}</div> : null}
      </div>

      {counted ? (
        <div className="mt-4">
          <div className="bar" aria-hidden>
            {share > 0 ? <span className="bar-fill" style={{ width: `${Math.max(share * 100, 1.5)}%` }} /> : null}
          </div>
          <p className="mt-2 text-label text-sage">{given}</p>
          <p className="mt-1 max-w-prose text-sm text-sage">{windowDetail(t, window, dates)}</p>
        </div>
      ) : (
        // Why nothing is due is shown, line by line, where the zakat is worked out.
        <Link href="/zakat" className="mt-2 inline-flex min-h-[44px] items-center text-label font-semibold text-pine hover:text-ink">
          {t.year.howWorked}
        </Link>
      )}

      {givenAll && canClose ? (
        <div className="mt-6 border-t border-mist pt-4">
          <p className="max-w-prose text-base text-sage">{t.home.closeIntro}</p>
          <Link href="/year#freeze-year" className="btn-ghost mt-4 w-full sm:w-auto">
            {t.cycle.close}
          </Link>
        </div>
      ) : null}
    </header>
  );
}
