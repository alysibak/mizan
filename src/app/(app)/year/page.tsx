import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { yearSnapshots } from "@/db/schema";
import { getCurrentUser } from "@/lib/session";
import { loadReckoning } from "@/lib/reckoning";
import { hawlStatus, formatHijri } from "@/lib/hijri";
import { isIsoDay, isoDay, readableDay } from "@/lib/dates";
import { formatMoney, formatPercent } from "@/lib/money";
import { accountText } from "@/lib/account-locale";
import { fmt } from "@/i18n/config";
import { hijriWords, plural, windowDetail, withParts } from "@/i18n/app/formats";
import FreezeYearButton from "@/components/FreezeYearButton";
import SnapshotCompare from "@/components/SnapshotCompare";
import { parseMadhhab } from "@/lib/madhhab";
import EstimateBanner from "@/components/EstimateBanner";
import HawlCalendarLink from "@/components/HawlCalendarLink";
import { phoneReminder } from "@/lib/phone-reminder";
import HawlRestart from "@/components/HawlRestart";
import CycleActions from "@/components/CycleActions";
import CloseYearPath from "@/components/CloseYearPath";

export default async function YearPage({
  searchParams,
}: {
  searchParams: Promise<{ rolled?: string }>;
}) {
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
  const { t, intl, dates } = await accountText(settings.locale);
  const y = t.year;
  const words = hijriWords(t);
  const madhhab = parseMadhhab(settings.madhhab);
  const c = settings.currency;
  const money = (amount: number) => formatMoney(amount, c, intl);
  const day = (value: string | Date) => readableDay(value, dates);
  const dueNow = phase === "payable" && outstanding > 0;
  const cycleMet =
    phase === "payable" && result.isDue && outstanding === 0 && zakatPaid > 0;
  // The name the copy is kept under, unless it is changed.
  const freezeLabel =
    window.kind === "hawl"
      ? fmt(y.copyName.hawl, { date: day(window.cycleStart) })
      : fmt(y.copyName.gregorian, { year: window.cycleStart.slice(0, 4) });

  const perAssetHawl = assetRows
    .filter((a) => a.hawlStartDate && isIsoDay(a.hawlStartDate))
    .map((a) => ({
      id: a.id,
      label: a.label,
      status: hawlStatus(a.hawlStartDate!, today, calendar),
    }))
    .sort((a, b) => a.status.remainingDays - b.status.remainingDays);

  const anyAssetDue = perAssetHawl.some((a) => a.status.isComplete);
  const latestSnapshotId = latestFreeze?.id ?? null;
  const closeStep =
    outstanding > 0 ? "pay" : frozenThisCycle ? "roll" : "freeze";

  return (
    <div className="space-y-10">
      <header>
        <h1 className="font-serif text-3xl text-ink">{y.title}</h1>
        <p className="mt-2 max-w-xl text-base text-sage">{y.intro}</p>
        {madhhab !== "general" ? (
          <p className="mt-1 text-xs text-sage">{y.countedWay[madhhab]}</p>
        ) : null}
      </header>

      {rolled && isIsoDay(rolled) && hawl && isoDay(hawl.startDate) === rolled ? (
        <section className="border border-pine/40 bg-pine/5 px-5 py-5" role="status">
          <p className="eyebrow text-pine">{y.newYear}</p>
          <p className="mt-1 font-serif text-xl text-ink">{fmt(y.newYearStarts, { date: day(rolled) })}</p>
          <p className="mt-1 text-sm text-sage">{fmt(y.newYearKept, { kept: y.kept })}</p>
        </section>
      ) : null}

      {cycleMet && (
        <section className="border border-pine bg-pine/5 px-5 py-6">
          <p className="eyebrow text-pine">{y.allGiven}</p>
          <p className="mt-2 font-serif text-2xl text-ink">{t.home.allGiven}</p>
          <p className="mt-2 text-sm text-sage">{t.home.closeIntro}</p>
          <CycleActions
            currency={c}
            outstanding={0}
            phase="payable"
            latestSnapshotId={latestSnapshotId}
            frozenThisCycle={frozenThisCycle}
          />
        </section>
      )}

      {(dueNow || (anyAssetDue && phase === "payable" && outstanding > 0)) && (
        <section className="border border-pine bg-pine/5 px-5 py-6">
          <p className="eyebrow text-pine">
            {dueNow ? y.dayHasCome : y.reminderHasCome}
          </p>
          <p className="mt-2 font-serif text-3xl text-ink nums">{money(outstanding)}</p>
          <p className="mt-2 text-sm text-sage">{y.stillAfter[window.kind]}</p>
          <CycleActions
            currency={c}
            outstanding={outstanding}
            phase="payable"
            latestSnapshotId={latestSnapshotId}
            frozenThisCycle={frozenThisCycle}
          />
        </section>
      )}

      <section className="panel">
        <h2 className="font-serif text-xl text-ink">{y.figures}</h2>
        <dl className="mt-4 space-y-3 text-sm">
          <div className="ledger-row">
            <dt className="text-sage">{t.zakat.afterDebts}</dt>
            <dd className="nums font-medium">{money(result.netZakatable)}</dd>
          </div>
          <div className="ledger-row">
            <dt className="text-sage">{y.nisabBy[settings.nisabStandard === "silver" ? "silver" : "gold"]}</dt>
            <dd className="nums">{money(result.nisab)}</dd>
          </div>
          <div className="ledger-row">
            <dt className="text-sage">
              {fmt(phase === "payable" ? y.zakatDue : y.zakatSoFar, {
                rate: formatPercent(result.rate, result.basis === "solar" ? 3 : 1, intl),
              })}
            </dt>
            <dd className="nums font-medium text-pine">
              {result.isDue ? money(result.zakatDue) : y.none}
            </dd>
          </div>
          <div className="ledger-row">
            <dt className="text-sage">{y.givenSoFar}</dt>
            <dd className="nums">{money(zakatPaid)}</dd>
          </div>
          <div className="ledger-row">
            <dt className="text-ink">{phase === "payable" ? y.stillToGive : y.notGivenYet}</dt>
            <dd className="nums font-medium">{money(outstanding)}</dd>
          </div>
        </dl>
        <p className="mt-3 text-xs text-sage">{windowDetail(t, window, dates)}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/zakat" className="btn-ghost">
            {y.howWorked}
          </Link>
          <Link href="/statement" className="btn-ghost">
            {t.cycle.print}
          </Link>
        </div>
      </section>

      <section className="panel">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-serif text-xl text-ink">{t.home.dayTitle}</h2>
          <Link href="/settings#zakat-day" className="inline-flex min-h-[44px] items-center text-sm text-pine hover:underline">
            {hawl ? y.changeIt : t.home.setIt}
          </Link>
        </div>
        {hawl ? (
          <div className="mt-4">
            <div className="flex items-baseline justify-between text-sm">
              <span className="text-sage">{formatHijri(hawl.dueDate, calendar, words)}</span>
              <span className="font-medium text-ink">
                {hawl.isComplete ? t.home.hasCome : plural(t.home.daysLeft, hawl.remainingDays, intl)}
              </span>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden bg-mist">
              <div
                className="h-full bg-pine transition-all duration-700"
                style={{ width: `${Math.round(hawl.progress * 100)}%` }}
              />
            </div>
            <p className="mt-3 text-xs text-sage">
              {fmt(y.dayBody, {
                start: formatHijri(hawl.startDate, calendar, words),
                due: day(hawl.dueDate),
              })}
            </p>
            <div className="mt-3">
              <HawlCalendarLink
                dueDate={hawl.dueDate.toISOString().slice(0, 10)}
                {...phoneReminder(hawl.dueDate, today)}
              />
            </div>
            {!hawl.isComplete && (
              <HawlRestart
                madhhab={madhhab}
                hawlStart={isoDay(hawl.startDate)}
                today={isoDay(today)}
              />
            )}
          </div>
        ) : (
          <p className="mt-3 text-sm text-sage">{t.home.notSet}</p>
        )}
      </section>

      {perAssetHawl.length > 0 && (
        <section className="panel">
          <h2 className="font-serif text-xl text-ink">{y.remindersTitle}</h2>
          <p className="mt-1 text-sm text-sage">{y.remindersBody}</p>
          <ul className="mt-4 divide-y divide-mist border-t border-mist">
            {perAssetHawl.map((a) => (
              <li key={a.id} className="ledger-row">
                <div>
                  <p className="text-ink" dir="auto">{a.label}</p>
                  <p className="text-xs text-sage">
                    {fmt(y.dueOn, { date: formatHijri(a.status.dueDate, calendar, words) })}
                  </p>
                </div>
                <p className="text-sm text-ink">
                  {a.status.isComplete
                    ? t.home.hasCome
                    : plural(t.home.daysLeft, a.status.remainingDays, intl)}
                </p>
              </li>
            ))}
          </ul>
          <Link href="/assets" className="mt-3 inline-block text-sm text-pine hover:underline">
            {fmt(y.changeThem, { page: t.nav.assets })}
          </Link>
        </section>
      )}

      <SnapshotCompare freezes={recentFreezes.slice(0, 2)} t={t} intl={intl} dates={dates} />

      <section id="freeze-year" className="panel space-y-6">
        <div>
          <h2 className="font-serif text-xl text-ink">{y.closeTitle}</h2>
          <p className="mt-2 text-sm text-sage">
            {withParts(y.closeBody, {
              link: (
                <Link href="/tools/reckoning-night" className="text-pine hover:underline">
                  {y.stepByStep}
                </Link>
              ),
            })}
          </p>
          {phase === "payable" ? (
            <CloseYearPath
              current={closeStep}
              currency={c}
              outstanding={outstanding}
              latestSnapshotId={latestSnapshotId}
              t={t}
              intl={intl}
            />
          ) : null}
          <div className="mt-4">
            <FreezeYearButton
              defaultLabel={freezeLabel}
              emphasize={cycleMet}
              nextStart={hawl?.isComplete && !frozenThisCycle ? isoDay(hawl.dueDate) : null}
            />
          </div>
        </div>

        {snaps.length > 0 && (
          <div className="mt-8">
          <h3 className="font-serif text-lg text-ink">{y.kept}</h3>
          <ul className="mt-2 divide-y divide-mist border-t border-mist">
            {snaps.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/year/snapshots/${s.id}`}
                  className="ledger-row hover:bg-mist/30"
                >
                  <div>
                    <p className="font-medium text-ink" dir="auto">{s.label}</p>
                    <p className="text-xs text-sage">{day(s.takenAt)}</p>
                  </div>
                  <span className="text-sm text-pine">{y.open}</span>
                </Link>
              </li>
            ))}
          </ul>
          </div>
        )}
      </section>
      <EstimateBanner />
    </div>
  );
}
