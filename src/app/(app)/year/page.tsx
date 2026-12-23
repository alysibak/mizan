import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { yearSnapshots } from "@/db/schema";
import { getCurrentUser } from "@/lib/session";
import { loadReckoning } from "@/lib/reckoning";
import { hawlStatus, formatHijri } from "@/lib/hijri";
import { isIsoDay, isoDay, readableDay } from "@/lib/dates";
import { parseSnapshotPayload } from "@/lib/snapshot";
import { parseMadhhab } from "@/lib/madhhab";
import { phoneReminder } from "@/lib/phone-reminder";
import { accountText } from "@/lib/account-locale";
import { fmt } from "@/i18n/config";
import { hijriWords, plural, windowDetail, withParts } from "@/i18n/app/formats";
import FreezeYearButton from "@/components/FreezeYearButton";
import SnapshotCompare from "@/components/SnapshotCompare";
import EstimateBanner from "@/components/EstimateBanner";
import HawlCalendarLink from "@/components/HawlCalendarLink";
import HawlRestart from "@/components/HawlRestart";
import CloseYearPath from "@/components/CloseYearPath";
import DoneLine from "@/components/DoneLine";
import YearLine from "@/components/home/YearLine";
import { Money } from "@/components/home/Money";
import { IconLedger } from "@/components/icons";
import YearTop from "@/components/year/YearTop";
import { accountTitle } from "@/i18n/app/page-title";

const QUIET = "inline-flex min-h-[44px] items-center text-label font-semibold text-pine hover:text-ink";

export async function generateMetadata() {
  return accountTitle((t) => t.titles.year);
}

/**
 * This year: the year's zakat at a glance (what is due, given and left, as
 * Home says it), the zakat day on its line, closing the year, and the years
 * kept before it, each with what its zakat came to.
 */
export default async function YearPage({ searchParams }: { searchParams: Promise<{ rolled?: string }> }) {
  const user = (await getCurrentUser())!;
  const { rolled } = await searchParams;
  const [reckoning, snaps] = await Promise.all([
    loadReckoning(user.id),
    db
      .select({
        id: yearSnapshots.id,
        label: yearSnapshots.label,
        takenAt: yearSnapshots.takenAt,
        currency: yearSnapshots.currency,
        payload: yearSnapshots.payload,
      })
      .from(yearSnapshots)
      .where(eq(yearSnapshots.userId, user.id))
      .orderBy(desc(yearSnapshots.takenAt), desc(yearSnapshots.createdAt)),
  ]);
  const {
    settings,
    assets: assetRows,
    result,
    window,
    zakatPaid,
    outstanding,
    phase,
    hawl,
    latestFreeze,
    recentFreezes,
    frozenThisCycle,
    today,
    calendar,
  } = reckoning;
  const { locale, t, intl, dates } = await accountText(settings.locale);
  const y = t.year;
  const h = t.home;
  const words = hijriWords(t);
  const madhhab = parseMadhhab(settings.madhhab);
  const c = settings.currency;
  const day = (value: string | Date) => readableDay(value, dates);
  const cycleMet = phase === "payable" && result.isDue && outstanding === 0 && zakatPaid > 0;
  // The name the copy is kept under, unless it is changed.
  const freezeLabel =
    window.kind === "hawl"
      ? fmt(y.copyName.hawl, { date: day(window.cycleStart) })
      : fmt(y.copyName.gregorian, { year: window.cycleStart.slice(0, 4) });

  const perAssetHawl = assetRows
    .filter((a) => a.hawlStartDate && isIsoDay(a.hawlStartDate))
    .map((a) => ({ id: a.id, label: a.label, status: hawlStatus(a.hawlStartDate!, today, calendar) }))
    .sort((a, b) => a.status.remainingDays - b.status.remainingDays);

  const latestSnapshotId = latestFreeze?.id ?? null;
  const closeStep = outstanding > 0 ? "pay" : frozenThisCycle ? "roll" : "freeze";
  const justRolled = rolled && isIsoDay(rolled) && hawl && isoDay(hawl.startDate) === rolled;

  // Each year kept, with what its zakat came to and what was given against it.
  const kept = snaps.map((s) => {
    const payload = s.payload ? parseSnapshotPayload(s.payload) : null;
    return {
      id: s.id,
      label: s.label,
      takenAt: s.takenAt,
      currency: payload?.settings.currency ?? s.currency ?? c,
      zakat: payload?.result.zakatDue ?? null,
      given: payload?.givingYtd.zakat ?? null,
    };
  });
  const keptCents = kept.some((k) => k.zakat != null && Math.abs(k.zakat - Math.round(k.zakat)) >= 0.005) ? "always" : "auto";

  return (
    <div>
      {justRolled ? <DoneLine text={`${fmt(y.newYearStarts, { date: day(rolled) })} ${fmt(y.newYearKept, { kept: y.kept })}`} /> : null}

      <YearTop
        phase={phase}
        zakatDue={result.zakatDue}
        zakatPaid={zakatPaid}
        outstanding={outstanding}
        frozenThisCycle={frozenThisCycle}
        latestSnapshotId={latestSnapshotId}
        currency={c}
        t={t}
        intl={intl}
        notes={
          <>
            {phase !== "below_nisab" && result.zakatDue > 0 ? <p className="max-w-prose">{windowDetail(t, window, dates)}</p> : null}
            {madhhab !== "general" ? <p>{y.countedWay[madhhab]}</p> : null}
          </>
        }
      />
      <div className="mt-3 flex flex-wrap gap-x-6 border-t border-mist pt-1">
        <Link href="/zakat" className={QUIET}>
          {y.howWorked}
        </Link>
        <Link href="/statement" className={QUIET}>
          {t.cycle.print}
        </Link>
      </div>

      <section aria-labelledby="day-title" className="mt-12">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h2 id="day-title" className="font-serif text-h2 text-ink">
            {h.dayTitle}
          </h2>
          <Link href="/settings#zakat-day" className={QUIET}>
            {hawl ? y.changeIt : h.setIt}
          </Link>
        </div>
        {hawl ? (
          <div className="mt-3">
            <YearLine hawl={hawl} calendar={calendar} t={t} intl={intl} dates={dates} tone="page" />
            <p className="mt-4 max-w-prose text-sm text-sage">
              {fmt(y.dayBody, { start: formatHijri(hawl.startDate, calendar, words), due: day(hawl.dueDate) })}
            </p>
            <div className="mt-3">
              <HawlCalendarLink
                dueDate={hawl.dueDate.toISOString().slice(0, 10)}
                className="btn-ghost w-full sm:w-auto"
                {...phoneReminder(hawl.dueDate, today, locale)}
              />
            </div>
            {!hawl.isComplete ? <HawlRestart madhhab={madhhab} hawlStart={isoDay(hawl.startDate)} today={isoDay(today)} /> : null}
          </div>
        ) : (
          <div className="mt-3">
            <p className="text-label font-semibold text-ink">{h.hero.noDay}</p>
            <p className="mt-0.5 max-w-prose text-sm text-sage">{h.dueAfterYear}</p>
          </div>
        )}
      </section>

      {perAssetHawl.length > 0 ? (
        <section aria-labelledby="reminders-title" className="mt-12">
          <h2 id="reminders-title" className="font-serif text-h2 text-ink">
            {y.remindersTitle}
          </h2>
          <p className="mt-1 max-w-prose text-sm text-sage">{y.remindersBody}</p>
          <ul className="mt-4 border-t border-mist">
            {perAssetHawl.map((a) => (
              <li key={a.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-mist py-3">
                <div className="min-w-0">
                  <p className="break-words text-base font-semibold text-ink">
                    <bdi>{a.label}</bdi>
                  </p>
                  <p className="text-sm text-sage">{fmt(y.dueOn, { date: formatHijri(a.status.dueDate, calendar, words) })}</p>
                </div>
                <p className="ms-auto whitespace-nowrap text-label text-ink">
                  {a.status.isComplete ? h.hasCome : plural(h.daysLeft, a.status.remainingDays, intl)}
                </p>
              </li>
            ))}
          </ul>
          <Link href="/assets" className={QUIET + " mt-1"}>
            {fmt(y.changeThem, { page: t.nav.assets })}
          </Link>
        </section>
      ) : null}

      <section id="freeze-year" aria-labelledby="close-title" className="mt-12 scroll-mt-24">
        <h2 id="close-title" className="font-serif text-h2 text-ink">
          {y.closeTitle}
        </h2>
        <p className="mt-2 max-w-prose text-base text-sage">
          {withParts(y.closeBody, {
            link: (
              <Link href="/tools/reckoning-night" className="font-semibold text-pine hover:text-ink">
                {y.stepByStep}
              </Link>
            ),
          })}
        </p>
        {phase === "payable" ? <CloseYearPath current={closeStep} t={t} /> : null}
        <div className="mt-5">
          {/* A new year, or one now given in full, starts the form afresh: closing
              keeps this page, and the form must not keep last year's name. */}
          <FreezeYearButton
            key={`${window.cycleStart}-${cycleMet}`}
            defaultLabel={freezeLabel}
            emphasize={cycleMet}
            nextStart={hawl?.isComplete && !frozenThisCycle ? isoDay(hawl.dueDate) : null}
          />
        </div>
      </section>

      {kept.length > 0 ? (
        <section aria-labelledby="kept-title" className="mt-12">
          <h2 id="kept-title" className="font-serif text-h2 text-ink">
            {y.kept}
          </h2>
          {kept.some((k) => k.zakat != null) ? (
            <p className="mt-3 px-4 text-end text-label font-semibold text-sage sm:px-5" aria-hidden>
              {y.compare.zakat}
            </p>
          ) : null}
          <ul className="card mt-2 overflow-hidden">
            {kept.map((k) => (
              <li key={k.id} className="border-b border-mist last:border-b-0">
                <Link href={`/year/snapshots/${k.id}`} className="row flex flex-wrap gap-y-1 px-4 sm:px-5">
                  <span className="flex min-w-0 grow basis-[8rem] items-center gap-4">
                    <IconLedger className="h-6 w-6 shrink-0 text-sage" />
                    <span className="min-w-0">
                      <span className="row-title break-words">
                        <bdi>{k.label}</bdi>
                      </span>
                      <span className="row-detail whitespace-normal">
                        {fmt(y.keptOn, { date: day(k.takenAt) })}
                        {k.given != null && k.given > 0 ? (
                          <>
                            {" · "}
                            {withParts(h.hero.given, { amount: <Money amount={k.given} currency={k.currency} locale={intl} cents={keptCents} /> })}
                          </>
                        ) : null}
                      </span>
                    </span>
                  </span>
                  {k.zakat != null ? (
                    <span className="ms-auto block text-end">
                      <span className="sr-only">{y.compare.zakat} </span>
                      <Money amount={k.zakat} currency={k.currency} locale={intl} cents={keptCents} className="row-figure block whitespace-nowrap" />
                    </span>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
          <SnapshotCompare freezes={recentFreezes.slice(0, 2)} t={t} intl={intl} dates={dates} />
        </section>
      ) : null}

      <div className="mt-12 border-t border-mist pt-4">
        <EstimateBanner />
      </div>
    </div>
  );
}
