import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { isDemoUser } from "@/lib/demo";
import { loadReckoning } from "@/lib/reckoning";
import EstimateBanner from "@/components/EstimateBanner";
import HawlCalendarLink from "@/components/HawlCalendarLink";
import { phoneReminder } from "@/lib/phone-reminder";
import { emailEnabled } from "@/lib/email";
import { hasPassword } from "@/lib/api";
import FromThisPhone from "@/components/FromThisPhone";
import { membershipsOf, neighboursMode } from "@/lib/neighbours-store";
import EverythingElse from "@/components/EverythingElse";
import EasyCheck from "@/components/EasyCheck";
import HomeHero from "@/components/home/HomeHero";
import BalanceLine from "@/components/home/BalanceLine";
import OwnSummary from "@/components/home/OwnSummary";
import NextStep from "@/components/home/NextStep";
import YearLine from "@/components/home/YearLine";
import { messagesFor } from "@/i18n/messages";
import { fmt } from "@/i18n/config";
import { accountText, ledgerLabels } from "@/lib/account-locale";
import { accountTitle } from "@/i18n/app/page-title";
import { allUpdatedToday, staleDays } from "@/lib/updated";

export async function generateMetadata() {
  return accountTitle((t) => t.nav.home);
}

/**
 * Home: the money first. This year's zakat on the night panel, what counts
 * against the minimum, at most one next step, and what you own summed by
 * kind; then the rest of Mizan, quietly.
 */
export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ welcome?: string }>;
}) {
  const { welcome } = await searchParams;
  const user = (await getCurrentUser())!;
  const demo = isDemoUser(user);
  const desks = neighboursMode() === "off" ? [] : await membershipsOf(user.id);
  const {
    settings,
    assets: assetRows,
    liabilities,
    result,
    zakatPaid,
    outstanding,
    phase,
    hawl,
    latestFreeze,
    frozenThisCycle,
    calendar,
    metals,
    today,
  } = await loadReckoning(user.id);
  const { locale, t, intl, dates } = await accountText(settings.locale);
  const h = t.home;
  const c = settings.currency;
  // No figure entered or confirmed for a while: What you own says so (not in the read-only demo).
  const stamps = [...assetRows, ...liabilities].map((r) => r.updatedAt);
  const oldFor = demo ? null : staleDays(stamps, settings.timezone);
  // Every figure entered or confirmed today, as on the first Home after setup: nothing yet to update.
  const freshToday = !demo && allUpdatedToday(stamps, settings.timezone);
  // Nothing added yet: one thing to do, and nothing to weigh or price.
  const empty = assetRows.length === 0;

  const desk = desks.length ? { title: fmt(h.desk, { name: desks[0].partner.name }), detail: h.deskWhat } : null;
  const after = (
    <>
      {/* The rest of Mizan, after everything to do here. */}
      <EverythingElse currency={c} desk={desk} />
      <div className="space-y-2 border-t border-mist pt-5">
        <EasyCheck page="account" locale={locale} m={messagesFor(locale).common.easy} quiet />
        <EstimateBanner />
      </div>
    </>
  );

  if (empty) {
    const addWhatIOwn = (
      <div>
        <p className="max-w-prose text-base text-sage">{h.addIntro}</p>
        <Link href="/assets/new" className="btn-primary mt-5 w-full sm:w-auto">
          {h.addOwn}
        </Link>
      </div>
    );
    return (
      <div className="space-y-12">
        <div>
          <h1 className="font-serif text-h1 text-ink md:text-h1-lg">{h.nothingYet}</h1>
          {/* The first step: what this phone already worked out, in one tap, or
              else adding by hand. The shared demo cannot be added to. */}
          <div className="mt-3">
            {demo ? addWhatIOwn : <FromThisPhone currency={c} place="home" fallback={addWhatIOwn} labels={ledgerLabels(locale)} />}
          </div>
        </div>

        <section aria-labelledby="day-title" className="border-t border-mist pt-6">
          <h2 id="day-title" className="font-serif text-h2 text-ink">
            {h.dayTitle}
          </h2>
          {hawl ? (
            <div className="mt-4">
              <YearLine hawl={hawl} calendar={calendar} t={t} intl={intl} dates={dates} tone="page" />
              <div className="mt-4">
                <HawlCalendarLink dueDate={hawl.dueDate.toISOString().slice(0, 10)} {...phoneReminder(hawl.dueDate, today, locale)} />
              </div>
            </div>
          ) : (
            <div className="mt-2">
              <p className="text-label font-semibold text-ink">{h.hero.noDay}</p>
              <p className="mt-0.5 text-sm text-sage">{h.dueAfterYear}</p>
              <Link href="/settings#zakat-day" className="btn-ghost mt-4">
                {h.setDay}
              </Link>
            </div>
          )}
        </section>

        {after}
      </div>
    );
  }

  // What is left of getting started. The zakat day is not on it: the panel
  // above asks for it while it is unset.
  const checklist = [
    {
      done: !metals.stale,
      label: metals.reason === "aged" ? h.checklist.pricesAgain : h.checklist.pricesToday,
      href: "/settings#metal-prices",
    },
    {
      // Either is a way back in after a forgotten password; with Google,
      // Google is the way back in.
      done: !hasPassword(user) || Boolean(user.recoveryCodeHash) || (emailEnabled() && Boolean(user.emailVerifiedAt)),
      label: emailEnabled() ? h.checklist.codeOrEmail : h.checklist.code,
      href: "/settings#account",
    },
  ];
  const dueNow = phase === "payable" && outstanding > 0;
  const allGiven = phase === "payable" && outstanding <= 0 && result.isDue;
  // Closing the year waits until the zakat day is near; once all is given,
  // the panel above offers it.
  const nearDay = hawl && !dueNow && !allGiven && (hawl.isComplete || hawl.remainingDays <= 30);
  const letter = latestFreeze?.payload?.letterToNextYear
    ? { id: latestFreeze.id, takenAt: latestFreeze.takenAt, text: latestFreeze.payload.letterToNextYear }
    : null;

  return (
    <div data-wide className="space-y-12">
      <div className="space-y-10 lg:grid lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] lg:items-start lg:gap-10 lg:space-y-0">
        <div className="space-y-7">
          <HomeHero
            phase={phase}
            zakatDue={result.zakatDue}
            zakatPaid={zakatPaid}
            outstanding={outstanding}
            hawl={hawl}
            calendar={calendar}
            today={today}
            frozenThisCycle={frozenThisCycle}
            latestSnapshotId={latestFreeze?.id ?? null}
            currency={c}
            locale={locale}
            t={t}
            intl={intl}
            dates={dates}
          />
          <BalanceLine net={result.netZakatable} nisab={result.nisab} standard={settings.nisabStandard} currency={c} t={t} intl={intl} />
        </div>
        {/* What they own comes before any nudge: it is what Home is for. */}
        <div className="space-y-10">
          <OwnSummary lines={result.lines} liabilities={liabilities} staleDays={oldFor} update={!freshToday} currency={c} t={t} intl={intl} />
          <NextStep
            prices={metals.stale ? { reason: metals.reason, ageDays: metals.ageDays } : null}
            offerPhone={!demo}
            close={nearDay ? { payable: phase === "payable" } : null}
            welcome={welcome === "1" ? { hasAssets: true } : null}
            // The demo is read-only: a to-do list there could not be done.
            checklist={demo ? null : checklist}
            letter={letter}
            currency={c}
          />
        </div>
      </div>
      {after}
    </div>
  );
}
