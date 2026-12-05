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
      label: "Set your zakat day",
      href: "/settings#zakat-day",
    },
    {
      done: !empty,
      label: "Add what you own",
      href: "/assets",
    },
    // Prices only matter once there is something to weigh against the minimum.
    ...(empty
      ? []
      : [
          {
            done: !metalsStale,
            label:
              metals.reason === "aged"
                ? "Check gold and silver prices again"
                : "Check today’s gold and silver prices",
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
      label: emailEnabled()
        ? "Confirm your email, or save a code in case you forget your password"
        : "Save a code in case you forget your password",
      href: "/settings#account",
    },
  ];

  const c = settings.currency;
  const dueDay = hawl ? formatHijri(hawl.dueDate, calendar) : null;
  // One plain sentence first: do I owe zakat, how much, and when.
  const answer =
    phase === "unverified" || empty
      ? null
      : phase === "below_nisab"
        ? {
            title: "No zakat to pay right now.",
            body: `What counts for zakat, ${formatMoney(result.netZakatable, c, undefined, { whole: true })}, is below the minimum (nisab) of ${formatMoney(result.nisab, c, undefined, { whole: true })}.`,
          }
        : phase === "payable"
          ? null
          : {
              title: `Your zakat would be about ${formatMoney(result.zakatDue, c, undefined, { whole: true })}.`,
              body:
                (hawl
                  ? `Due on your zakat day, ${dueDay}.`
                  : "Due one lunar year after you first had the minimum (nisab). Set that day, and Mizan will tell you when.") +
                (zakatPaid > 0 ? ` You have given ${formatMoney(zakatPaid, c)} so far.` : ""),
            };

  const allGiven = phase === "payable" && zakatOutstanding === 0 && result.isDue;
  // The page's heading is the answer itself: what is owed, or what to do first.
  const heading = empty
    ? "Nothing added yet"
    : dueNow
      ? `Zakat to give now: ${formatMoney(zakatOutstanding, c)}`
      : allGiven
        ? "You have given all of this year’s zakat."
        : (answer?.title ?? "Your zakat");

  const addWhatIOwn = (
    <div>
      <p className="text-base text-sage">Add your savings, cash and gold, and Mizan works out your zakat.</p>
      <Link href="/assets" className="btn-primary mt-4 w-full py-3 text-base sm:w-auto">
        Add what I own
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
          {isDemoUser(user) ? addWhatIOwn : <FromThisPhone currency={c} place="home" fallback={addWhatIOwn} />}
        </div>
      ) : null}

      {answer ? (
        <section className="-mt-6">
          <p className="text-base text-sage">{answer.body}</p>
          {!hawl && phase !== "below_nisab" ? (
            <Link href="/settings#zakat-day" className="btn-primary mt-4">
              Set my zakat day
            </Link>
          ) : null}
        </section>
      ) : null}

      {dueNow && (
        <section className="-mt-6">
          <p className="text-base text-sage">
            Your zakat day has come, and you have more than the minimum (nisab).
          </p>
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
          <p className="text-base text-sage">
            Close the year: Mizan keeps a copy and starts counting the next one.
          </p>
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
            <span className="block text-base font-medium text-ink">Mosque desk: {desks[0].partner.name}</span>
            <span className="block text-sm text-sage">Needs, payments to confirm, and reports</span>
          </span>
          <span aria-hidden className="text-xl text-pine">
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
          <h2 className="font-serif text-lg text-ink">Your zakat day</h2>
          <Link href={hawl ? "/year" : "/settings#zakat-day"} className="inline-flex min-h-[44px] items-center text-sm text-pine hover:underline">
            {hawl ? "See this year" : "Set it"}
          </Link>
        </div>
        {hawl ? (
          <div className="mt-4">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="text-sage">{dueDay}</span>
              <span className="font-medium text-ink">
                {hawl.isComplete
                  ? "It has come"
                  : `${hawl.remainingDays} ${hawl.remainingDays === 1 ? "day" : "days"} left`}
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
                {...phoneReminder(hawl.dueDate, today)}
              />
            </div>
          </div>
        ) : (
          <p className="mt-3 text-sm text-sage">Not set yet.</p>
        )}
      </section>

      {/* Only near the zakat day: until then it is one more thing to read. */}
      {!empty && hawl && !dueNow && (hawl.isComplete || hawl.remainingDays <= 30) && (
        <section className="border border-mist px-5 py-5">
          <p className="eyebrow">When your zakat day comes</p>
          <p className="mt-1 font-serif text-xl text-ink">Close the year, step by step</p>
          <p className="mt-1 text-sm text-sage">
            Check for anything you forgot, give your zakat, then close the
            year.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/tools/reckoning-night" className="btn-primary">
              Start
            </Link>
            {phase === "payable" ? (
              <Link href="/year#freeze-year" className="btn-ghost">
                Go to the last step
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

      <EasyCheck page="account" locale="en" m={messagesFor("en").common.easy} />
      <EstimateBanner />
    </div>
  );
}
