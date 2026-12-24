import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { assets, liabilities } from "@/db/schema";
import { getCurrentUser, getUserSettings } from "@/lib/session";
import { accountText, ledgerLabels } from "@/lib/account-locale";
import { isDemoUser } from "@/lib/demo";
import { parseMadhhab } from "@/lib/madhhab";
import { calculateZakat } from "@/lib/zakat";
import { zakatInputFrom } from "@/lib/reckoning";
import { sumCents } from "@/lib/money";
import { daysSince } from "@/lib/updated";
import { hawlStatus, parseHijriCalendar } from "@/lib/hijri";
import { isoDay } from "@/lib/dates";
import { userToday, userTodayIso } from "@/lib/today";
import { holdingMoves, holdingOf, trendSteps } from "@/lib/trend";
import { figureDay, figureDaysFrom, keepFigureDay } from "@/lib/figure-days";
import { fmt } from "@/i18n/config";
import { plural, withParts } from "@/i18n/app/formats";
import FromThisPhone from "@/components/FromThisPhone";
import BottomBar from "@/components/BottomBar";
import DoneLine from "@/components/DoneLine";
import { BigFigure, Money } from "@/components/home/Money";
import Register from "@/components/own/Register";
import UpdateChange from "@/components/own/UpdateChange";
import OwnTrend from "@/components/own/OwnTrend";
import { accountTitle } from "@/i18n/app/page-title";

export async function generateMetadata() {
  return accountTitle((t) => t.nav.assets);
}

/**
 * What I own: a register of what you have, grouped by kind, and the debts
 * taken off it. The whole and what counts for zakat come first, as figures;
 * each line opens its own page; "Add" is the one action.
 */
export default async function AssetsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; label?: string; done?: string; id?: string; n?: string }>;
}) {
  const params = await searchParams;
  // Older links asked for a kind and a name here; adding has its own page now.
  if (params.category || params.label) {
    const q = new URLSearchParams();
    if (params.category) q.set("category", params.category);
    if (params.label) q.set("label", params.label);
    redirect(`/assets/new?${q}`);
  }

  const user = (await getCurrentUser())!;
  const settings = await getUserSettings(user.id);
  const { locale, t, intl, dates } = await accountText(settings.locale);
  const a = t.assets;
  const madhhab = parseMadhhab(settings.madhhab);
  const demo = isDemoUser(user);
  const c = settings.currency;

  const [assetRows, liabilityRows] = await Promise.all([
    db.select().from(assets).where(eq(assets.userId, user.id)).orderBy(desc(assets.createdAt)),
    db.select().from(liabilities).where(eq(liabilities.userId, user.id)).orderBy(desc(liabilities.createdAt)),
  ]);
  const result = calculateZakat(zakatInputFrom(settings, assetRows, liabilityRows));
  const now = new Date();
  const days = (stamp: string | null) => daysSince(stamp, settings.timezone, now);

  // What just happened, carried in the address by the page that did it.
  const named = (id?: string) =>
    [...assetRows, ...liabilityRows].find((r) => r.id === id)?.label ?? null;
  const count = Number(params.n);
  const done =
    params.done === "added" && named(params.id)
      ? fmt(a.done.added, { label: named(params.id)! })
      : params.done === "saved"
        ? a.done.saved
        : params.done === "removed"
          ? a.done.removed
          : params.done === "updated" && Number.isInteger(count) && count > 0
            ? plural(a.done.updated, count, intl)
            : params.done === "imported" && Number.isInteger(count) && count > 0
              ? plural(t.importSheet.added, count, intl)
              : null;

  const add = (className: string) => (
    <Link href="/assets/new" className={"btn-primary " + className}>
      {a.add}
    </Link>
  );

  // Nothing yet: one first step. Figures worked out on this phone come in
  // with one tap; otherwise, adding by hand.
  const sheet = (
    <Link href="/assets/import" className="inline-flex min-h-[44px] items-center text-sm font-semibold text-pine hover:text-ink">
      {t.importSheet.title}
    </Link>
  );
  if (assetRows.length === 0 && liabilityRows.length === 0) {
    const first = (
      <div>
        <p className="max-w-prose text-base text-sage">{t.home.addIntro}</p>
        <Link href="/assets/new" className="btn-primary mt-6 w-full sm:w-auto">
          {t.home.addOwn}
        </Link>
      </div>
    );
    return (
      <div>
        {done ? <DoneLine text={done} /> : null}
        <h1 className="font-serif text-h1 text-ink md:text-h1-lg">{a.title}</h1>
        <p className="mt-3 text-label font-semibold text-ink">{t.home.nothingYet}</p>
        <div className="mt-2">
          {demo ? first : <FromThisPhone currency={c} place="home" fallback={first} labels={ledgerLabels(locale)} />}
        </div>
        <div className="mt-12 border-t border-mist pt-3">{sheet}</div>
      </div>
    );
  }

  const total = sumCents(assetRows.map((r) => r.amount));

  // The whole across this zakat year (or calendar year, with no zakat day
  // set), from the days kept. When the whole differs from the last day kept,
  // or nothing is kept yet, today's row is kept here too: the line then ends
  // on the figure above it, and the first look gives the year its start. So
  // is a last day kept without its holdings, so the next change can say what moved.
  const today = userTodayIso(settings.timezone, now);
  const from = settings.hawlStartDate
    ? isoDay(hawlStatus(settings.hawlStartDate, userToday(settings.timezone, now), parseHijriCalendar(settings.hijriCalendar)).startDate)
    : `${today.slice(0, 4)}-01-01`;
  const kept = await figureDaysFrom(user.id, from);
  const latest = kept.reduce<(typeof kept)[number] | null>((a, d) => (!a || d.day > a.day ? d : a), null);
  if (!demo && (!latest || latest.currency !== c || Math.abs(latest.own - total) >= 0.005 || !latest.holdings)) {
    await keepFigureDay(figureDay(user.id, settings, assetRows, result, now));
  }
  const steps = trendSteps(
    [...kept.filter((d) => d.day !== today), { day: today, currency: c, own: total, holdings: assetRows.map(holdingOf) }],
    { start: from, end: today, currency: c },
  );
  // What moved the whole at each step, when both days' holdings were kept.
  const moves = steps.map((s, i) => {
    const before = steps[i - 1]?.holdings;
    return before && s.holdings ? holdingMoves(before, s.holdings).map(({ label, by, kind }) => ({ label, by, kind })) : [];
  });

  return (
    <div>
      {done ? (
        <DoneLine text={done}>
          {params.done === "updated" ? (
            <UpdateChange
              now={{ own: total, due: result.zakatDue }}
              currency={c}
              locale={intl}
              labels={{ own: a.title, zakat: t.home.hero.thisYear, change: a.done.change }}
            />
          ) : null}
        </DoneLine>
      ) : null}
      <header className="md:flex md:items-end md:justify-between md:gap-8">
        <div className="min-w-0 flex-1 [container-type:inline-size]">
          <h1>
            <span className="block text-label font-semibold text-sage">{a.title}</span>
            <span className="mt-1 block text-ink">
              <BigFigure amount={total} currency={c} locale={intl} />
            </span>
          </h1>
          <p className="mt-3 flex flex-wrap items-baseline gap-x-2 text-label text-sage">
            {t.home.balance.counts}
            <Money amount={result.netZakatable} currency={c} locale={intl} className="font-serif text-xl font-medium text-ink" />
          </p>
        </div>
        <div className="mt-5 flex flex-wrap gap-3 md:mt-0 md:shrink-0 md:pb-1">
          <Link href="/assets/update" className="btn-ghost w-full sm:w-auto">
            {t.home.own.update}
          </Link>
          {add("hidden md:inline-flex")}
        </div>
      </header>

      {steps.length > 1 ? (
        <div className="mt-10">
          <OwnTrend
            steps={steps.map(({ day, value }) => ({ day, value }))}
            moves={moves}
            from={from}
            today={today}
            currency={c}
            intl={intl}
            dates={dates}
            labels={{ ...a.trend, title: t.year.window.label[settings.hawlStartDate ? "hawl" : "gregorian"] }}
          />
        </div>
      ) : null}

      {demo ? null : (
        <div className="mt-8 empty:hidden">
          <FromThisPhone currency={c} labels={ledgerLabels(locale)} />
        </div>
      )}

      <div className="mt-10">
        <Register
          assets={assetRows.map((r) => ({ ...r, days: days(r.updatedAt) }))}
          debts={liabilityRows.map((r) => ({ ...r, days: days(r.updatedAt) }))}
          currency={c}
          madhhab={madhhab}
          t={t}
          intl={intl}
          dates={dates}
          locale={locale}
          highlight={params.done === "added" || params.done === "saved" ? (params.id ?? null) : null}
        />
      </div>

      <div className="mt-10 border-t border-mist pt-3 text-sm text-sage">
        {assetRows.some((r) => r.category === "receivables") ? (
          <p className="py-2">
            {withParts(a.forgive, {
              link: (
                <Link href="/tools/forgive" className="text-pine">
                  {a.forgiveLink}
                </Link>
              ),
            })}
          </p>
        ) : null}
        {sheet}
      </div>

      <BottomBar over="tabs">{add("w-full")}</BottomBar>
    </div>
  );
}
