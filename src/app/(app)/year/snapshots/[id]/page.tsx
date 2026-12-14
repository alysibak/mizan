import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { yearSnapshots } from "@/db/schema";
import { getCurrentUser } from "@/lib/session";
import { loadReckoning } from "@/lib/reckoning";
import { parseSnapshotPayload } from "@/lib/snapshot";
import { isoDay, readableDay } from "@/lib/dates";
import { formatMoney, formatPercent } from "@/lib/money";
import { accountText } from "@/lib/account-locale";
import { fmt } from "@/i18n/config";
import { categoryWords, withParts } from "@/i18n/app/formats";
import DeleteSnapshotButton from "@/components/DeleteSnapshotButton";
import PrintButton from "@/components/PrintButton";
import RollHawlButton from "@/components/RollHawlButton";

type Ctx = { params: Promise<{ id: string }> };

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
  const money = (amount: number) => formatMoney(amount, c, intl);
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

  const nextYear = (
    <section className={"print:hidden " + (closesCurrentCycle ? "border border-pine/40 bg-pine/5 px-5 py-5" : "panel")}>
      <h2 className="font-serif text-lg text-ink">{t.cycle.nextYear}</h2>
      <p className="mt-2 text-sm text-sage">{k.nextBody}</p>
      <div className="mt-4">
        {!hawl ? (
          <p className="text-sm text-sage">
            {withParts(k.first, {
              link: (
                <Link href="/settings#zakat-day" className="text-pine hover:underline">
                  {k.setDay}
                </Link>
              ),
            })}
          </p>
        ) : !closesCurrentCycle ? (
          <p className="text-sm text-sage">{fmt(k.earlier, { date: day(hawl.startDate) })}</p>
        ) : hawl.isComplete ? (
          <RollHawlButton nextStart={isoDay(hawl.dueDate)} />
        ) : (
          <p className="text-sm text-sage">{fmt(k.runsUntil, { date: day(hawl.dueDate) })}</p>
        )}
      </div>
    </section>
  );

  return (
    <div className="document-print space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-serif text-2xl text-ink print:text-3xl">Mizan</p>
          <p className="eyebrow mt-3">{k.eyebrow}</p>
          <h1 className="mt-1 font-serif text-3xl text-ink" dir="auto">{row.label}</h1>
          <p className="mt-2 text-sm text-sage">{fmt(k.keptOn, { date: day(row.takenAt) })}</p>
        </div>
        <div className="flex gap-2 print:hidden">
          <PrintButton label={k.print} />
          <Link href="/year" className="btn-ghost">
            {t.common.back}
          </Link>
          <DeleteSnapshotButton id={row.id} />
        </div>
      </header>

      {closesCurrentCycle ? nextYear : null}

      {payload.letterToNextYear ? (
        <section className="border border-brass/40 bg-brass/5 px-5 py-6">
          <p className="eyebrow">{k.yourNote}</p>
          <p className="mt-3 whitespace-pre-wrap font-serif text-lg leading-relaxed text-ink" dir="auto">
            {payload.letterToNextYear}
          </p>
        </section>
      ) : null}

      <section className="panel">
        <h2 className="font-serif text-lg text-ink">{k.figures}</h2>
        <dl className="mt-3 space-y-2 text-sm">
          <div className="ledger-row">
            <dt className="text-sage">{k.countedAfterDebts}</dt>
            <dd className="nums">{money(r.netZakatable)}</dd>
          </div>
          <div className="ledger-row">
            <dt className="text-sage">
              {t.year.nisabBy[payload.settings.nisabStandard === "silver" ? "silver" : "gold"]}
            </dt>
            <dd className="nums">{money(r.nisab)}</dd>
          </div>
          <div className="ledger-row">
            <dt className="text-ink">{k.zakat}</dt>
            <dd className="font-serif text-xl nums text-pine">
              {r.isDue ? money(r.zakatDue) : k.noneBelow}
            </dd>
          </div>
          <div className="ledger-row">
            <dt className="text-sage">
              {fmt(k.rate, { rate: formatPercent(r.rate, r.basis === "solar" ? 3 : 1, intl) })}
            </dt>
            <dd className="nums text-sage">{r.basis === "solar" ? k.solarYear : k.lunarYear}</dd>
          </div>
          <div className="ledger-row">
            <dt className="text-sage">{fmt(k.given, { window: windowLabel })}</dt>
            <dd className="nums">{money(payload.givingYtd.zakat)}</dd>
          </div>
          {payload.givingYtd.fitr ? (
            <div className="ledger-row">
              <dt className="text-sage">{k.fitrGiven}</dt>
              <dd className="nums">{money(payload.givingYtd.fitr)}</dd>
            </div>
          ) : null}
        </dl>
      </section>

      <section className="panel">
        <h2 className="font-serif text-lg text-ink">{k.owned}</h2>
        {payload.assets.length === 0 ? (
          <p className="mt-3 text-sm text-sage">{k.nothing}</p>
        ) : (
          <ul className="mt-3">
            {payload.assets.map((a, i) => (
              <li key={i} className="ledger-row">
                <div>
                  <p className="text-ink" dir="auto">{a.label}</p>
                  <p className="text-xs text-sage">{categoryWords(t, a.category).label}</p>
                </div>
                <p className="nums">{money(a.amount)}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {closesCurrentCycle ? null : nextYear}

      <p className="text-xs text-sage">{k.staysAsItWas}</p>

      <div className="flex flex-wrap gap-3 print:hidden">
        <Link href="/dashboard" className="btn-ghost">
          {k.backHome}
        </Link>
      </div>
    </div>
  );
}
