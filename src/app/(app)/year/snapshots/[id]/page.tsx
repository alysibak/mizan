import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { yearSnapshots } from "@/db/schema";
import { getCurrentUser } from "@/lib/session";
import { loadReckoning } from "@/lib/reckoning";
import { parseSnapshotPayload } from "@/lib/snapshot";
import { isoDay, readableDay } from "@/lib/dates";
import { formatPercent } from "@/lib/money";
import { accountText } from "@/lib/account-locale";
import { fmt } from "@/i18n/config";
import { categoryWords, withParts } from "@/i18n/app/formats";
import DeleteSnapshotButton from "@/components/DeleteSnapshotButton";
import PrintButton from "@/components/PrintButton";
import RollHawlButton from "@/components/RollHawlButton";
import { Money } from "@/components/home/Money";
import { QUIET_LINK } from "@/components/quiet-link";
import { RuledLine, SHEET, SHEET_HEADING, TotalLine } from "@/components/RuledLine";
import type { Metadata } from "next";
import { accountTitle } from "@/i18n/app/page-title";
import { latinKeepsSize } from "@/components/latin-words";

type Ctx = { params: Promise<{ id: string }> };

/** Named by the copy's own name: "Zakat year 1447 · A year you kept". */
export async function generateMetadata({ params }: Ctx): Promise<Metadata> {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return {};
  const [row] = await db
    .select({ label: yearSnapshots.label })
    .from(yearSnapshots)
    .where(and(eq(yearSnapshots.id, id), eq(yearSnapshots.userId, user.id)))
    .limit(1);
  return accountTitle((t) => (row ? `${row.label} · ${t.copy.eyebrow}` : t.copy.eyebrow));
}

export default async function SnapshotPage({ params }: Ctx) {
  const user = (await getCurrentUser())!;
  const { id } = await params;
  const [[row], reckoning] = await Promise.all([
    db
      .select()
      .from(yearSnapshots)
      .where(and(eq(yearSnapshots.id, id), eq(yearSnapshots.userId, user.id)))
      .limit(1),
    loadReckoning(user.id),
  ]);
  if (!row) notFound();

  const payload = parseSnapshotPayload(row.payload);
  if (!payload) notFound();

  const c = row.currency;
  const r = payload.result;
  const { hawl, latestFreeze, frozenThisCycle, settings } = reckoning;
  const { t, intl, dates } = await accountText(settings.locale);
  const k = t.copy;
  // A figure on the sheet: tabular, cents always, the currency a step quieter.
  const figure = (amount: number, className = "font-serif text-lg font-medium text-ink") => (
    <Money amount={amount} currency={c} locale={intl} cents="always" className={"whitespace-nowrap " + className} />
  );
  const day = (value: string | Date) => readableDay(value, dates);
  // Rolling belongs to the freeze that closed the current cycle, once that
  // hawl is complete. Older freezes are history only.
  const closesCurrentCycle = latestFreeze?.id === row.id && frozenThisCycle;
  const windowLabel =
    payload.givingYtd.windowStart && payload.givingYtd.windowEnd
      ? fmt(k.range, {
          start: day(payload.givingYtd.windowStart),
          end: day(payload.givingYtd.windowEnd),
        })
      : String(payload.givingYtd.year);
  const link = "text-pine underline decoration-pine/40 decoration-1 underline-offset-[0.2em] hover:decoration-pine";

  // Starting the next year: said first, marked in pine, when this copy closed
  // the year now ending; otherwise a quiet note after the figures.
  const nextYear = (
    <section
      aria-labelledby="next-year"
      className={"mt-8 print:hidden " + (closesCurrentCycle ? "border-s-2 border-pine ps-4" : "border-t border-mist pt-6")}
    >
      <h2 id="next-year" className="font-serif text-h2 text-ink">
        {t.cycle.nextYear}
      </h2>
      <p className="mt-2 max-w-prose text-base text-sage">{k.nextBody}</p>
      <div className="mt-4">
        {!hawl ? (
          <p className="text-base text-sage">
            {withParts(k.first, {
              link: (
                <Link href="/settings#zakat-day" className={link}>
                  {k.setDay}
                </Link>
              ),
            })}
          </p>
        ) : !closesCurrentCycle ? (
          <p className="text-base text-sage">{fmt(k.earlier, { date: day(hawl.startDate) })}</p>
        ) : hawl.isComplete ? (
          <RollHawlButton nextStart={isoDay(hawl.dueDate)} />
        ) : (
          <p className="text-base text-sage">{fmt(k.runsUntil, { date: day(hawl.dueDate) })}</p>
        )}
      </div>
    </section>
  );
  const standard = payload.settings.nisabStandard === "silver" ? "silver" : "gold";

  return (
    <div className="document-print md:max-w-3xl">
      {/* On paper the copy carries its own letterhead; on screen the app's header says Mizan. */}
      <header>
        <p lang="en" className="in-english hidden print:mb-5 print:block">
          <span className="nums block font-serif text-[1.75rem] font-medium leading-none text-ink">Mizan</span>
        </p>
        <p className="eyebrow">{k.eyebrow}</p>
        <h1 className={"mt-1 font-serif text-h1 text-ink md:text-h1-lg " + latinKeepsSize(row.label)} dir="auto">
          {row.label}
        </h1>
        <p className="mt-2 text-base text-sage">{fmt(k.keptOn, { date: day(row.takenAt) })}</p>
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 print:hidden">
          <PrintButton label={k.print} />
          <Link href="/year" className={"text-label " + QUIET_LINK}>
            {t.common.back}
          </Link>
        </div>
      </header>

      {closesCurrentCycle ? nextYear : null}

      {/* The note left for the year after: a letter, quoted as written. */}
      {payload.letterToNextYear ? (
        <figure className="mt-8 border-s-2 border-brass ps-4">
          <figcaption className="text-label font-semibold text-sage">{k.yourNote}</figcaption>
          <blockquote
            className={"mt-2 whitespace-pre-wrap font-serif text-xl leading-relaxed text-ink " + latinKeepsSize(payload.letterToNextYear)}
            dir="auto"
          >
            {payload.letterToNextYear}
          </blockquote>
        </figure>
      ) : null}

      <div className={"mt-8 " + SHEET}>
        <section aria-labelledby="kept-figures">
          <h2 id="kept-figures" className={SHEET_HEADING}>
            {k.figures}
          </h2>
          <dl>
            <RuledLine rule="none" label={k.countedAfterDebts} value={figure(r.netZakatable)} />
            <RuledLine label={t.year.nisabBy[standard]} value={figure(r.nisab, "font-serif text-lg text-sage")} />
            <RuledLine
              label={fmt(k.rate, { rate: formatPercent(r.rate, r.basis === "solar" ? 3 : 1, intl) })}
              value={<span className="text-sage">{r.basis === "solar" ? k.solarYear : k.lunarYear}</span>}
            />
            <TotalLine
              label={k.zakat}
              value={
                r.isDue ? (
                  figure(r.zakatDue, "font-serif text-[2rem] font-medium leading-tight text-ink")
                ) : (
                  <span className="text-base text-sage">{k.noneBelow}</span>
                )
              }
            />
            <RuledLine label={fmt(k.given, { window: windowLabel })} value={figure(payload.givingYtd.zakat)} />
            {payload.givingYtd.fitr ? (
              <RuledLine label={k.fitrGiven} value={figure(payload.givingYtd.fitr)} />
            ) : null}
          </dl>
        </section>

        <section aria-labelledby="kept-owned">
          <h2 id="kept-owned" className={SHEET_HEADING}>
            {k.owned}
          </h2>
          {payload.assets.length === 0 ? (
            <p className="py-3 text-base text-sage">{k.nothing}</p>
          ) : (
            <dl>
              {payload.assets.map((a, i) => (
                <RuledLine
                  key={i}
                  rule={i === 0 ? "none" : "hair"}
                  label={<bdi>{a.label}</bdi>}
                  detail={categoryWords(t, a.category).label}
                  value={figure(a.amount)}
                />
              ))}
            </dl>
          )}
        </section>
      </div>

      <p className="mt-4 max-w-prose text-sm text-sage">{k.staysAsItWas}</p>

      {closesCurrentCycle ? null : nextYear}

      {/* The end of the page: home, and, set apart and quiet, deleting the copy. */}
      <div className="mt-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-mist pt-5 print:hidden">
        <Link href="/dashboard" className={"text-label " + QUIET_LINK}>
          {k.backHome}
        </Link>
        <DeleteSnapshotButton id={row.id} />
      </div>
    </div>
  );
}
