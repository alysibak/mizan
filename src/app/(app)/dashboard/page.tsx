import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { isDemoUser } from "@/lib/demo";
import { loadReckoning } from "@/lib/reckoning";
import { formatHijri } from "@/lib/hijri";
import { formatMoney } from "@/lib/money";
import Scale from "@/components/Scale";
import EstimateBanner from "@/components/EstimateBanner";
import DashboardNotices from "@/components/DashboardNotices";
import HawlCalendarLink from "@/components/HawlCalendarLink";
import { phoneReminder } from "@/lib/phone-reminder";
import CycleActions from "@/components/CycleActions";
import LastLetterCard from "@/components/LastLetterCard";
import { emailEnabled } from "@/lib/email";
import { hasPassword } from "@/lib/api";
import FromThisPhone, { FromThisPhoneNotice } from "@/components/FromThisPhone";
import { membershipsOf, neighboursMode } from "@/lib/neighbours-store";
import EverythingElse from "@/components/EverythingElse";
import EasyCheck from "@/components/EasyCheck";
import { messagesFor } from "@/i18n/messages";
import { fmt } from "@/i18n/config";
import { hijriWords, plural } from "@/i18n/app/formats";
import { accountText, ledgerLabels } from "@/lib/account-locale";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ welcome?: string }>;
}) {
  const { welcome } = await searchParams;
  const user = (await getCurrentUser())!;
  const desks = neighboursMode() === "off" ? [] : await membershipsOf(user.id);
  const {
    settings,
    assets: assetRows,
    result,
    zakatPaid,
    outstanding: zakatOutstanding,
    phase,
    hawl,
    latestFreeze,
    frozenThisCycle,
    calendar,
    metals,
    today,
  } = await loadReckoning(user.id);
  const { locale, t, intl } = await accountText(settings.locale);
  const h = t.home;

  const lastLetter = latestFreeze?.payload?.letterToNextYear
    ? {
        id: latestFreeze.id,
        takenAt: latestFreeze.takenAt,
        letter: latestFreeze.payload.letterToNextYear,
      }
    : null;

  const dueNow = phase === "payable" && zakatOutstanding > 0;
  const metalsStale = metals.stale;
  // Nothing added yet: one thing to do, and nothing to weigh or price.
  const empty = assetRows.length === 0;
  const latestSnapshotId = latestFreeze?.id ?? null;

  const checklist = [
    {
      done: Boolean(settings.hawlStartDate),
      label: h.checklist.zakatDay,
      href: "/settings#zakat-day",
    },
    {
      done: !empty,
      label: h.checklist.addOwn,
      href: "/assets",
    },
    // Prices only matter once there is something to weigh against the minimum.
    ...(empty
      ? []
      : [
          {
            done: !metalsStale,
            label: metals.reason === "aged" ? h.checklist.pricesAgain : h.checklist.pricesToday,
            href: "/settings#metal-prices",
          },
        ]),
    {
      // Either is a way back in after a forgotten password; with Google,
      // Google is the way back in.
      done:
        !hasPassword(user) ||
        Boolean(user.recoveryCodeHash) ||
        (emailEnabled() && Boolean(user.emailVerifiedAt)),
      label: emailEnabled() ? h.checklist.codeOrEmail : h.checklist.code,
      href: "/settings#account",
    },
  ];

  const c = settings.currency;
  const money = (n: number) => formatMoney(n, c, intl);
  const whole = (n: number) => formatMoney(n, c, intl, { whole: true });
  const dueDay = hawl ? formatHijri(hawl.dueDate, calendar, hijriWords(t)) : null;
  // One plain sentence first: do I owe zakat, how much, and when.
  const answer =
    phase === "unverified" || empty
      ? null
      : phase === "below_nisab"
        ? {
            title: h.belowTitle,
            body: fmt(h.belowBody, { net: whole(result.netZakatable), nisab: whole(result.nisab) }),
          }
        : phase === "payable"
          ? null
          : {
              title: fmt(h.aboutTitle, { amount: whole(result.zakatDue) }),
              body:
                (dueDay ? fmt(h.dueOn, { date: dueDay }) : h.dueAfterYear) +
                (zakatPaid > 0 ? " " + fmt(h.givenSoFar, { amount: money(zakatPaid) }) : ""),
            };

  const allGiven = phase === "payable" && zakatOutstanding === 0 && result.isDue;
  // The page's heading is the answer itself: what is owed, or what to do first.
  const heading = empty
    ? h.nothingYet
    : dueNow
      ? fmt(h.giveNow, { amount: money(zakatOutstanding) })
      : allGiven
        ? h.allGiven
        : (answer?.title ?? h.yourZakat);

  const addWhatIOwn = (
    <div>
      <p className="text-base text-sage">{h.addIntro}</p>
      <Link href="/assets" className="btn-primary mt-4 w-full py-3 text-base sm:w-auto">
        {h.addOwn}
      </Link>
    </div>
  );

  return (
    <div className="space-y-10">
      <h1 className="font-serif text-3xl leading-tight text-ink nums sm:text-4xl">{heading}</h1>

      {/* The first step: what this phone already worked out, in one tap, or
          else adding by hand. The shared demo cannot be added to. */}
      {empty ? (
        <div className="-mt-6">
          {isDemoUser(user) ? addWhatIOwn : <FromThisPhone currency={c} place="home" fallback={addWhatIOwn} labels={ledgerLabels(locale)} />}
        </div>
      ) : null}

      {answer ? (
        <section className="-mt-6">
          <p className="text-base text-sage">{answer.body}</p>
          {!hawl && phase !== "below_nisab" ? (
            <Link href="/settings#zakat-day" className="btn-primary mt-4">
              {h.setDay}
            </Link>
          ) : null}
        </section>
      ) : null}

      {dueNow && (
        <section className="-mt-6">
          <p className="text-base text-sage">{h.dayHasCome}</p>
          <CycleActions
            currency={c}
            outstanding={zakatOutstanding}
            phase={phase}
            latestSnapshotId={latestSnapshotId}
            frozenThisCycle={frozenThisCycle}
          />
        </section>
      )}

      {allGiven && (
        <section className="-mt-6">
          <p className="text-base text-sage">{h.closeIntro}</p>
          <CycleActions
            currency={c}
            outstanding={0}
            phase="payable"
            latestSnapshotId={latestSnapshotId}
            frozenThisCycle={frozenThisCycle}
          />
        </section>
      )}

      {/* The shared demo cannot be added to; with nothing added, the step above offers them. */}
      {isDemoUser(user) || empty ? null : <FromThisPhoneNotice />}

      {/* People who run a mosque's needs desk find it from Home. */}
      {desks.length ? (
        <Link href="/partner" className="flex min-h-[64px] items-center justify-between gap-3 border-2 border-pine/30 bg-pine/5 px-4 py-3 hover:border-pine">
          <span>
            <span className="block text-base font-medium text-ink">{fmt(h.desk, { name: desks[0].partner.name })}</span>
            <span className="block text-sm text-sage">{h.deskWhat}</span>
          </span>
          <span aria-hidden className="text-xl text-pine rtl:rotate-180">
            →
          </span>
        </Link>
      ) : null}

      {/* With nothing added, the first step above is the welcome, and prices can wait. */}
      <DashboardNotices
        items={checklist}
        metalsStale={metalsStale && !empty}
        metalsReason={metals.reason}
        metalsAgeDays={metals.ageDays}
        welcome={welcome === "1" && !empty}
        hasAssets={!empty}
        part="top"
        currency={settings.currency}
      />

      {/* An empty scale would only say nothing is due, before anything is known. */}
      {empty ? null : (
        <Scale
          net={result.netZakatable}
          nisab={result.nisab}
          currency={c}
          standardLabel={settings.nisabStandard}
          variant="panel"
        />
      )}

      <section className="panel">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-lg text-ink">{h.dayTitle}</h2>
          <Link href={hawl ? "/year" : "/settings#zakat-day"} className="inline-flex min-h-[44px] items-center text-sm text-pine hover:underline">
            {hawl ? h.seeYear : h.setIt}
          </Link>
        </div>
        {hawl ? (
          <div className="mt-4">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="text-sage">{dueDay}</span>
              <span className="font-medium text-ink">
                {hawl.isComplete ? h.hasCome : plural(h.daysLeft, hawl.remainingDays, intl)}
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden bg-mist">
              <div
                className="h-full bg-pine transition-all duration-700"
                style={{ width: `${Math.round(hawl.progress * 100)}%` }}
              />
            </div>
            <div className="mt-3">
              <HawlCalendarLink
                dueDate={hawl.dueDate.toISOString().slice(0, 10)}
                {...phoneReminder(hawl.dueDate, today, locale)}
              />
            </div>
          </div>
        ) : (
          <p className="mt-3 text-sm text-sage">{h.notSet}</p>
        )}
      </section>

      {/* Only near the zakat day: until then it is one more thing to read. */}
      {!empty && hawl && !dueNow && (hawl.isComplete || hawl.remainingDays <= 30) && (
        <section className="border border-mist px-5 py-5">
          <p className="eyebrow">{h.whenComes}</p>
          <p className="mt-1 font-serif text-xl text-ink">{h.stepByStep}</p>
          <p className="mt-1 text-sm text-sage">{h.stepsIntro}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/tools/reckoning-night" className="btn-primary">
              {h.start}
            </Link>
            {phase === "payable" ? (
              <Link href="/year#freeze-year" className="btn-ghost">
                {h.lastStep}
              </Link>
            ) : null}
          </div>
        </section>
      )}

      {/* The demo is read-only: a to-do list there could not be done. */}
      {isDemoUser(user) ? null : (
        <DashboardNotices
          items={checklist}
          welcome={welcome === "1"}
          part="bottom"
        />
      )}

      {lastLetter ? (
        <LastLetterCard
          snapshotId={lastLetter.id}
          takenAt={lastLetter.takenAt}
          letter={lastLetter.letter}
        />
      ) : null}

      {/* The rest of Mizan, after everything to do here. */}
      <EverythingElse currency={c} />

      <EasyCheck page="account" locale={locale} m={messagesFor(locale).common.easy} />
      <EstimateBanner />
    </div>
  );
}
