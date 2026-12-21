import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { loadReckoning, sumTypeInWindow } from "@/lib/reckoning";
import { formatHijri, gregorianToHijri } from "@/lib/hijri";
import { readableDay } from "@/lib/dates";
import { amountParam, formatMoney, formatPercent, sumCents } from "@/lib/money";
import { parseMadhhab } from "@/lib/madhhab";
import { dateInWindow } from "@/lib/giving-window";
import { parseGivingType } from "@/lib/giving";
import { accountText } from "@/lib/account-locale";
import { fmt, localePath } from "@/i18n/config";
import { categoryWords, hijriWords, plural, windowDetail, withParts } from "@/i18n/app/formats";
import PrintButton from "@/components/PrintButton";
import EstimateBanner from "@/components/EstimateBanner";
import CycleActions from "@/components/CycleActions";
import { ASNAF } from "@/lib/asnaf";

export default async function StatementPage() {
  const user = (await getCurrentUser())!;
  const {
    settings,
    liabilities: liabilityRows,
    giving: givingRows,
    result: r,
    window,
    zakatPaid,
    outstanding,
    phase,
    hawl,
    latestFreeze,
    frozenThisCycle,
    today,
    calendar,
  } = await loadReckoning(user.id);
  const { t, locale, intl, dates } = await accountText(settings.locale);
  const k = t.statement;
  const hijriYear = gregorianToHijri(today, calendar).year;
  const madhhab = parseMadhhab(settings.madhhab);
  const c = settings.currency;
  const money = (amount: number) => formatMoney(amount, c, intl);
  const day = (value: string | Date) => readableDay(value, dates);
  const hijri = (value: Date) => formatHijri(value, calendar, hijriWords(t));
  const windowLabel = t.year.window.label[window.kind];
  const standard = settings.nisabStandard === "silver" ? "silver" : "gold";
  const giftType = (value: string) => t.give.types[parseGivingType(value) ?? "sadaqah"];
  const groupName = (key: string) =>
    Object.hasOwn(t.give.groups, key) ? t.give.groups[key as keyof typeof t.give.groups] : key;
  // The phase in the account's words: the same choice duePhaseLabel makes in English.
  const phaseText =
    phase === "unverified" || phase === "below_nisab" || phase === "payable"
      ? t.zakat.phase[phase]
      : settings.hawlStartDate
        ? t.zakat.phase.notYet
        : t.zakat.phase.noDay;
  // In English, How it works; the other languages have the sources page.
  const methodHref = locale === "en" ? "/method" : localePath(locale, "/sources");
  const sadaqahPaid = sumTypeInWindow(givingRows, "sadaqah", window);
  const purificationPaid = sumTypeInWindow(givingRows, "purification", window);
  const fitrPaid = sumTypeInWindow(givingRows, "fitr", window);
  const yearGiving = givingRows.filter((g) => dateInWindow(g.date, window));
  const printed = day(today);
  const title =
    window.kind === "hawl"
      ? fmt(k.titleHawl, { start: day(window.cycleStart), end: day(window.end) })
      : fmt(k.titleYear, { year: window.cycleStart.slice(0, 4), hijri: String(hijriYear) });

  const asnafTotals = ASNAF.map((a) => ({
    key: a.key,
    label: groupName(a.key),
    amount: sumCents(
      yearGiving
        .filter((g) => g.type === "zakat" && g.asnaf === a.key)
        .map((g) => g.amount),
    ),
  })).filter((a) => a.amount > 0);

  return (
    <div className="document-print space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-serif text-2xl text-ink print:text-3xl">Mizan</p>
          <p className="eyebrow mt-3">{k.eyebrow}</p>
          <h1 className="mt-1 font-serif text-3xl text-ink">{title}</h1>
          <p className="mt-2 text-sm text-sage">
            {fmt(k.preparedFor, { name: user.name, date: printed })} · {t.settings.counted.madhhabs[madhhab]}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <PrintButton label={t.copy.print} />
          <Link href="/zakat" className="btn-ghost">
            {t.year.howWorked}
          </Link>
        </div>
      </header>

      <div className="print:hidden">
        <EstimateBanner />
      </div>

      {hawl?.isComplete && r.isDue && outstanding > 0 && (
        <div className="card border-pine/40 bg-pine/5 p-5">
          <p className="font-serif text-xl text-ink">{k.dayHasCome}</p>
          <p className="mt-1 text-sm text-sage">{fmt(k.stillToGive, { amount: money(outstanding) })}</p>
          <Link
            href={`/giving?type=zakat&amount=${amountParam(outstanding)}`}
            className="btn-primary mt-4 print:hidden"
          >
            {k.noteGiven}
          </Link>
        </div>
      )}

      <section className="card p-5">
        <h2 className="font-serif text-lg text-ink">{k.howCounted}</h2>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-sage">{k.madhhab}</dt>
            <dd className="text-ink">{t.settings.counted.madhhabs[madhhab]}</dd>
          </div>
          <div>
            <dt className="text-sage">{k.nisabBy}</dt>
            <dd className="text-ink">{k.nisab[standard]}</dd>
          </div>
          <div>
            <dt className="text-sage">{k.yearBy}</dt>
            <dd className="text-ink">
              {fmt(settings.calendarBasis === "solar" ? k.solar : k.lunar, {
                rate: formatPercent(r.rate, r.basis === "solar" ? 3 : 1, intl),
              })}
            </dd>
          </div>
          <div>
            <dt className="text-sage">{k.prices}</dt>
            <dd className="nums text-ink">
              {money(settings.goldPricePerGram)} / {money(settings.silverPricePerGram)}
            </dd>
          </div>
          <div>
            <dt className="text-sage">{k.zakatYear}</dt>
            <dd className="text-ink">
              {hawl
                ? `${fmt(k.hawl, { start: hijri(hawl.startDate), end: hijri(hawl.dueDate) })} · ${
                    hawl.isComplete ? k.hawlCome : plural(k.daysLeft, hawl.remainingDays, intl)
                  }`
                : k.notSet}
            </dd>
          </div>
        </dl>
      </section>

      <section className="card overflow-hidden p-0">
        <h2 className="border-b border-mist px-5 py-4 font-serif text-lg text-ink">
          {k.counts}
        </h2>
        {r.lines.length === 0 ? (
          <p className="px-5 py-6 text-sm text-sage">{k.nothing}</p>
        ) : (
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={k.counts}>
            <table className="w-full min-w-[30rem] text-start text-sm">
              <thead className="border-b border-mist text-xs uppercase tracking-wide text-sage">
                <tr>
                  <th className="px-5 py-2 text-start font-medium">{k.what}</th>
                  <th className="px-5 py-2 text-start font-medium">{k.value}</th>
                  <th className="px-5 py-2 text-start font-medium">{k.counted}</th>
                </tr>
              </thead>
              <tbody>
                {r.lines.map((line, i) => (
                  <tr key={i} className="border-b border-mist/70">
                    <td className="px-5 py-2">
                      <p className="text-ink" dir="auto">{line.label}</p>
                      <p className="text-xs text-sage">{categoryWords(t, line.category, madhhab).label}</p>
                    </td>
                    <td className="px-5 py-2 nums">{money(line.amount)}</td>
                    <td className="px-5 py-2 nums">{money(line.zakatableAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {liabilityRows.length > 0 && (
        <section className="card overflow-hidden p-0">
          <h2 className="border-b border-mist px-5 py-4 font-serif text-lg text-ink">
            {k.debts}
          </h2>
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={k.debts}>
            <table className="w-full min-w-[30rem] text-start text-sm">
              <thead className="border-b border-mist text-xs uppercase tracking-wide text-sage">
                <tr>
                  <th className="px-5 py-2 text-start font-medium">{k.what}</th>
                  <th className="px-5 py-2 text-start font-medium">{k.amount}</th>
                  <th className="px-5 py-2 text-start font-medium">{k.counted}</th>
                </tr>
              </thead>
              <tbody>
                {liabilityRows.map((l) => (
                  <tr key={l.id} className="border-b border-mist/70">
                    <td className="px-5 py-2 text-ink" dir="auto">{l.label}</td>
                    <td className="px-5 py-2 nums">{money(l.amount)}</td>
                    <td className="px-5 py-2 text-sage">
                      {l.deductible ? k.takenOff : k.notTakenOff}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="card p-5">
        <h2 className="font-serif text-lg text-ink">{k.sum}</h2>
        <dl className="mt-3 space-y-2 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-sage">{t.zakat.allCounts}</dt>
            <dd className="nums">{money(r.grossZakatable)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-sage">{t.zakat.debtsTakenOff}</dt>
            <dd className="nums text-danger">{formatMoney(-r.deductibleLiabilities, c, intl, { signed: true })}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-sage">{t.zakat.afterDebts}</dt>
            <dd className="nums font-medium">{money(r.netZakatable)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-sage">{t.year.nisabBy[standard]}</dt>
            <dd className="nums">{money(r.nisab)}</dd>
          </div>
          <div className="flex justify-between gap-4 border-t border-mist pt-2">
            <dt className="text-ink">{phase === "payable" ? k.zakatDue : k.zakatSoFar}</dt>
            <dd className="font-serif text-xl nums text-pine">{r.isDue ? money(r.zakatDue) : t.copy.noneBelow}</dd>
          </div>
          <div className="text-xs">
            <dt className="sr-only">{k.status}</dt>
            <dd className="text-sage">{phaseText}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-sage">{fmt(k.givenIn, { window: windowLabel })}</dt>
            <dd className="nums">{money(zakatPaid)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-sage">{t.year.stillToGive}</dt>
            <dd className="nums font-medium">{money(outstanding)}</dd>
          </div>
          {/* Only shown for someone who chose to note sadaqah; nothing asks for it. */}
          {sadaqahPaid > 0 && (
            <div className="flex justify-between gap-4">
              <dt className="text-sage">{fmt(k.sadaqahIn, { window: windowLabel })}</dt>
              <dd className="nums">{money(sadaqahPaid)}</dd>
            </div>
          )}
          {purificationPaid > 0 && (
            <div className="flex justify-between gap-4">
              <dt className="text-sage">{fmt(k.interestIn, { window: windowLabel })}</dt>
              <dd className="nums">{money(purificationPaid)}</dd>
            </div>
          )}
          {fitrPaid > 0 && (
            <div className="flex justify-between gap-4">
              <dt className="text-sage">{fmt(k.fitrIn, { window: windowLabel })}</dt>
              <dd className="nums">{money(fitrPaid)}</dd>
            </div>
          )}
        </dl>
        <p className="mt-3 text-xs text-sage">
          {windowDetail(t, window, dates)} {k.interestNote}
        </p>
        <div className="mt-4 print:hidden">
          <CycleActions
            currency={c}
            outstanding={outstanding}
            phase={phase}
            latestSnapshotId={latestFreeze?.id ?? null}
            frozenThisCycle={frozenThisCycle}
          />
        </div>
      </section>

      {asnafTotals.length > 0 && (
        <section className="card p-5">
          <h2 className="font-serif text-lg text-ink">{k.byGroup}</h2>
          <dl className="mt-3 space-y-2 text-sm">
            {asnafTotals.map((a) => (
              <div key={a.key} className="flex justify-between gap-4">
                <dt className="text-sage">{a.label}</dt>
                <dd className="nums">{money(a.amount)}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {yearGiving.length > 0 && (
        <section className="card overflow-hidden p-0">
          <h2 className="border-b border-mist px-5 py-4 font-serif text-lg text-ink">
            {fmt(k.gave, { window: windowLabel })}
          </h2>
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={k.gaveLabel}>
            <table className="w-full min-w-[30rem] text-start text-sm">
              <thead className="border-b border-mist text-xs uppercase tracking-wide text-sage">
                <tr>
                  <th className="px-5 py-2 text-start font-medium">{k.date}</th>
                  <th className="px-5 py-2 text-start font-medium">{k.kind}</th>
                  <th className="px-5 py-2 text-start font-medium">{k.to}</th>
                  <th className="px-5 py-2 text-start font-medium">{k.amount}</th>
                </tr>
              </thead>
              <tbody>
                {yearGiving.map((g) => (
                  <tr key={g.id} className="border-b border-mist/70">
                    <td className="px-5 py-2 nums text-sage">{day(g.date)}</td>
                    <td className="px-5 py-2 text-ink">
                      {g.type === "zakat" && g.asnaf ? fmt(k.zakatTo, { group: groupName(g.asnaf) }) : giftType(g.type)}
                    </td>
                    <td className="px-5 py-2 text-sage" dir="auto">{g.recipient || g.note || "—"}</td>
                    <td className="px-5 py-2 nums">{money(g.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <p className="text-xs leading-relaxed text-sage">
        {withParts(k.disclaimer, {
          link: (
            <Link href={methodHref} className="text-pine hover:underline">
              {t.zakat.methodLink}
            </Link>
          ),
        })}
      </p>
    </div>
  );
}
