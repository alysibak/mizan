import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { loadReckoning, sumTypeInWindow } from "@/lib/reckoning";
import { formatHijri, gregorianToHijri } from "@/lib/hijri";
import { readableDay } from "@/lib/dates";
import { formatPercent, sumCents } from "@/lib/money";
import { parseMadhhab } from "@/lib/madhhab";
import { dateInWindow } from "@/lib/giving-window";
import { parseGivingType } from "@/lib/giving";
import { accountText } from "@/lib/account-locale";
import { fmt, localePath } from "@/i18n/config";
import { categoryWords, hijriWords, plural, windowDetail, withParts } from "@/i18n/app/formats";
import PrintButton from "@/components/PrintButton";
import EstimateBanner from "@/components/EstimateBanner";
import CycleActions from "@/components/CycleActions";
import { Money } from "@/components/home/Money";
import { QUIET_LINK } from "@/components/quiet-link";
import { RuledLine, SHEET, SHEET_HEADING, TotalLine, TotalSum } from "@/components/RuledLine";
import { ASNAF } from "@/lib/asnaf";
import { accountTitle } from "@/i18n/app/page-title";
import { plainMoney } from "@/components/plain-money";

const HEADING = SHEET_HEADING;
const Line = RuledLine;

/*
 * The sheet's tables answer to their own width in ems, so large text counts
 * as narrow as well as a small phone does. Under 26em the quieter columns
 * fold under the first one; under 13.5em each row stacks, its figure under
 * its name, so nothing needs scrolling sideways. The explicit roles keep a
 * restacked table a table to screen readers.
 */
const REGION = "overflow-x-auto [container-type:inline-size]";
const TABLE = "w-full text-start [@container(max-width:13.5em)]:block";
const HEAD = "[@container(max-width:13.5em)]:sr-only";
const BODY = "[@container(max-width:13.5em)]:block";
const ROW = "border-b border-mist last:border-b-0 [@container(max-width:13.5em)]:block [@container(max-width:13.5em)]:py-3";
/** A column heading: plain words over a hairline, never capitals. */
const TH = "py-2 text-sm font-semibold text-sage";
const CELL = "py-3 align-baseline";
/** A cell that stacks under the one before it when the table is very narrow. */
const TD =
  CELL +
  " [@container(max-width:13.5em)]:block [@container(max-width:13.5em)]:pe-0 [@container(max-width:13.5em)]:ps-0 [@container(max-width:13.5em)]:py-0.5 [@container(max-width:13.5em)]:text-start";
/** A quieter column, folded under the first when the table is narrow. */
const FOLDS = "[@container(max-width:26em)]:hidden";

export async function generateMetadata() {
  return accountTitle((t) => t.statement.eyebrow);
}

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
  const money = (amount: number) => plainMoney(amount, c, intl);
  // A figure on the sheet: tabular, cents always, the currency a step quieter.
  const figure = (amount: number, className = "font-serif text-lg font-medium text-ink") => (
    <Money amount={amount} currency={c} locale={intl} cents="always" className={"whitespace-nowrap " + className} />
  );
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
  // Each day in the title keeps whole on a line, and breaks only when wider than it (large text).
  const title =
    window.kind === "hawl"
      ? k.titleHawl.split(/(\{start\}|\{end\})/).map((part, i) =>
          part === "{start}" || part === "{end}" ? (
            <span key={i} className="inline-block">
              {day(part === "{start}" ? window.cycleStart : window.end)}
            </span>
          ) : (
            part
          ),
        )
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

  // When the day has come and zakat is still to give, that is said first, with
  // the one thing to do; otherwise the year's actions follow the sheet.
  const dueNow = Boolean(hawl?.isComplete && r.isDue && outstanding > 0);
  const actions = (
    <div className="print:hidden">
      <CycleActions
        currency={c}
        outstanding={outstanding}
        phase={phase}
        latestSnapshotId={latestFreeze?.id ?? null}
        frozenThisCycle={frozenThisCycle}
      />
    </div>
  );

  return (
    <div className="document-print md:max-w-3xl">
      {/* On paper the statement carries its own letterhead; on screen the app's header says Mizan. */}
      <header>
        <p className="nums hidden font-serif text-[1.75rem] font-medium leading-none text-ink print:mb-5 print:block">Mizan</p>
        <p className="eyebrow">{k.eyebrow}</p>
        <h1 className="mt-1 font-serif text-h1 text-ink md:text-h1-lg">{title}</h1>
        {/* The school's name keeps whole ("General / undecided"), breaking only when wider than the line. */}
        <p className="mt-2 text-base text-sage">
          {fmt(k.preparedFor, { name: user.name, date: printed })} ·{" "}
          <span className="inline-block">{t.settings.counted.madhhabs[madhhab]}</span>
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 print:hidden">
          <PrintButton label={t.copy.print} />
          <Link href="/zakat" className={"text-label " + QUIET_LINK}>
            {t.year.howWorked}
          </Link>
        </div>
      </header>

      <div className="mt-6 print:hidden">
        <EstimateBanner />
      </div>

      {dueNow ? (
        <div className="mt-6 border-s-2 border-pine ps-4">
          <p className="font-serif text-h2 text-ink">{k.dayHasCome}</p>
          <p className="mt-1 text-base text-sage">{fmt(k.stillToGive, { amount: money(outstanding) })}</p>
          {actions}
        </div>
      ) : null}

      {/* The sheet: one document, ruled like the receipt it comes from. */}
      <div className={"mt-6 print:mt-0 " + SHEET}>
        <section aria-labelledby="statement-how">
          <h2 id="statement-how" className={HEADING}>
            {k.howCounted}
          </h2>
          <dl>
            <Line rule="none" label={k.madhhab} value={t.settings.counted.madhhabs[madhhab]} />
            <Line label={k.nisabBy} value={k.nisab[standard]} />
            <Line
              label={k.yearBy}
              value={fmt(settings.calendarBasis === "solar" ? k.solar : k.lunar, {
                rate: formatPercent(r.rate, r.basis === "solar" ? 3 : 1, intl),
              })}
            />
            <Line
              label={k.prices}
              value={
                <span className="nums">
                  <span className="whitespace-nowrap">{money(settings.goldPricePerGram)}</span> /{" "}
                  <span className="whitespace-nowrap">{money(settings.silverPricePerGram)}</span>
                </span>
              }
            />
            <Line
              label={k.zakatYear}
              value={hawl ? fmt(k.hawl, { start: hijri(hawl.startDate), end: hijri(hawl.dueDate) }) : k.notSet}
              detail={hawl ? (hawl.isComplete ? k.hawlCome : plural(k.daysLeft, hawl.remainingDays, intl)) : null}
            />
          </dl>
        </section>

        <section aria-labelledby="statement-counts">
          <h2 id="statement-counts" className={HEADING}>
            {k.counts}
          </h2>
          {r.lines.length === 0 ? (
            <p className="border-t border-mist py-3 text-base text-sage">{k.nothing}</p>
          ) : (
            <div className={REGION} tabIndex={0} role="region" aria-label={k.counts}>
              <table role="table" className={TABLE}>
                <thead role="rowgroup" className={HEAD}>
                  <tr role="row" className="border-b border-mist">
                    <th role="columnheader" scope="col" className={TH + " pe-3 text-start"}>
                      {k.what}
                    </th>
                    {/* Narrow, the value moves under the name, where only part counts. */}
                    <th role="columnheader" scope="col" className={TH + " px-3 text-end " + FOLDS}>
                      {k.value}
                    </th>
                    <th role="columnheader" scope="col" className={TH + " ps-3 text-end"}>
                      {k.counted}
                    </th>
                  </tr>
                </thead>
                <tbody role="rowgroup" className={BODY}>
                  {r.lines.map((line, i) => (
                    <tr role="row" key={i} className={ROW}>
                      <td role="cell" className={TD + " pe-3"}>
                        <span className="block break-words text-base text-ink" dir="auto">
                          {line.label}
                        </span>
                        <span className="block text-sm text-sage">
                          {categoryWords(t, line.category, madhhab).label}
                          {line.zakatablePortion < 1 ? (
                            <span className="hidden [@container(max-width:26em)]:inline">
                              {" · "}
                              {withParts(t.zakat.portionOf, {
                                percent: formatPercent(line.zakatablePortion, 0, intl),
                                amount: <Money amount={line.amount} currency={c} locale={intl} quiet="" />,
                              })}
                            </span>
                          ) : null}
                        </span>
                      </td>
                      <td role="cell" className={CELL + " px-3 text-end " + FOLDS}>
                        {figure(line.amount, "font-serif text-base text-sage")}
                      </td>
                      <td role="cell" className={TD + " ps-3 text-end"}>
                        {figure(line.zakatableAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {liabilityRows.length > 0 && (
          <section aria-labelledby="statement-debts">
            <h2 id="statement-debts" className={HEADING}>
              {k.debts}
            </h2>
            <div className={REGION} tabIndex={0} role="region" aria-label={k.debts}>
              <table role="table" className={TABLE}>
                <thead role="rowgroup" className={HEAD}>
                  <tr role="row" className="border-b border-mist">
                    <th role="columnheader" scope="col" className={TH + " pe-3 text-start"}>
                      {k.what}
                    </th>
                    <th role="columnheader" scope="col" className={TH + " px-3 text-end"}>
                      {k.amount}
                    </th>
                    <th role="columnheader" scope="col" className={TH + " ps-3 text-end"}>
                      {k.counted}
                    </th>
                  </tr>
                </thead>
                <tbody role="rowgroup" className={BODY}>
                  {liabilityRows.map((l) => (
                    <tr role="row" key={l.id} className={ROW}>
                      <td role="cell" className={TD + " pe-3 text-base text-ink"} dir="auto">
                        {l.label}
                      </td>
                      <td role="cell" className={TD + " px-3 text-end"}>
                        {figure(l.amount)}
                      </td>
                      <td role="cell" className={TD + " ps-3 text-end text-sm text-sage"}>
                        {l.deductible ? k.takenOff : k.notTakenOff}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <section aria-labelledby="statement-sum">
          <h2 id="statement-sum" className={HEADING}>
            {k.sum}
          </h2>
          <dl>
            <Line rule="none" label={t.zakat.allCounts} value={figure(r.grossZakatable)} />
            {r.deductibleLiabilities > 0 ? (
              <>
                <Line label={t.zakat.debtsTakenOff} value={figure(-r.deductibleLiabilities)} />
                <Line rule="sum" strong label={t.zakat.afterDebts} value={figure(r.netZakatable)} />
              </>
            ) : null}
            <Line label={t.year.nisabBy[standard]} value={figure(r.nisab, "font-serif text-lg text-sage")} />
            {/* The zakat: the figure the sheet comes to, under a double rule. */}
            <TotalLine
              label={phase === "payable" ? k.zakatDue : k.zakatSoFar}
              value={
                r.isDue ? (
                  <TotalSum amount={r.zakatDue} currency={c} locale={intl} />
                ) : (
                  <span className="text-base text-sage">{t.copy.noneBelow}</span>
                )
              }
            />
            <div className="pb-3">
              <dt className="sr-only">{k.status}</dt>
              <dd className="text-sm text-sage">{phaseText}</dd>
            </div>
            <Line label={fmt(k.givenIn, { window: windowLabel })} value={figure(zakatPaid)} />
            <Line rule="sum" strong label={t.year.stillToGive} value={figure(outstanding)} />
            {/* Only shown for someone who chose to note them; nothing asks for it. */}
            {sadaqahPaid > 0 && <Line label={fmt(k.sadaqahIn, { window: windowLabel })} value={figure(sadaqahPaid)} />}
            {purificationPaid > 0 && (
              <Line label={fmt(k.interestIn, { window: windowLabel })} value={figure(purificationPaid)} />
            )}
            {fitrPaid > 0 && <Line label={fmt(k.fitrIn, { window: windowLabel })} value={figure(fitrPaid)} />}
          </dl>
          <p className="border-t border-mist pt-3 text-sm text-sage">
            {windowDetail(t, window, dates)} {k.interestNote}
          </p>
        </section>

        {asnafTotals.length > 0 && (
          <section aria-labelledby="statement-groups">
            <h2 id="statement-groups" className={HEADING}>
              {k.byGroup}
            </h2>
            <dl>
              {asnafTotals.map((a, i) => (
                <Line key={a.key} rule={i === 0 ? "none" : "hair"} label={a.label} value={figure(a.amount)} />
              ))}
            </dl>
          </section>
        )}

        {yearGiving.length > 0 && (
          <section aria-labelledby="statement-gave">
            <h2 id="statement-gave" className={HEADING}>
              {fmt(k.gave, { window: windowLabel })}
            </h2>
            <div className={REGION} tabIndex={0} role="region" aria-label={k.gaveLabel}>
              <table role="table" className={TABLE}>
                <thead role="rowgroup" className={HEAD}>
                  <tr role="row" className="border-b border-mist">
                    {/* Narrow, the day and who it went to sit under the kind. */}
                    <th role="columnheader" scope="col" className={TH + " pe-3 text-start " + FOLDS}>
                      {k.date}
                    </th>
                    <th role="columnheader" scope="col" className={TH + " px-3 text-start [@container(max-width:26em)]:ps-0"}>
                      {k.kind}
                    </th>
                    <th role="columnheader" scope="col" className={TH + " px-3 text-start " + FOLDS}>
                      {k.to}
                    </th>
                    <th role="columnheader" scope="col" className={TH + " ps-3 text-end"}>
                      {k.amount}
                    </th>
                  </tr>
                </thead>
                <tbody role="rowgroup" className={BODY}>
                  {yearGiving.map((g) => {
                    const to = g.recipient || g.note || null;
                    return (
                      <tr role="row" key={g.id} className={ROW}>
                        <td role="cell" className={CELL + " whitespace-nowrap pe-3 text-sm text-sage nums " + FOLDS}>
                          {day(g.date)}
                        </td>
                        <td role="cell" className={TD + " px-3 [@container(max-width:26em)]:ps-0"}>
                          <span className="block text-base text-ink">
                            {g.type === "zakat" && g.asnaf ? fmt(k.zakatTo, { group: groupName(g.asnaf) }) : giftType(g.type)}
                          </span>
                          <span className="hidden text-sm text-sage [@container(max-width:26em)]:block">
                            <span className="nums">{day(g.date)}</span>
                            {to ? (
                              <>
                                {" · "}
                                <bdi>{to}</bdi>
                              </>
                            ) : null}
                          </span>
                        </td>
                        <td role="cell" className={CELL + " px-3 text-base text-sage " + FOLDS} dir="auto">
                          {to ?? "—"}
                        </td>
                        <td role="cell" className={TD + " ps-3 text-end"}>
                          {figure(g.amount)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>

      {dueNow ? null : actions}

      <p className="mt-8 max-w-prose text-sm leading-relaxed text-sage">
        {withParts(k.disclaimer, {
          link: (
            <Link
              href={methodHref}
              className="text-pine underline decoration-pine/40 decoration-1 underline-offset-[0.2em] hover:decoration-pine"
            >
              {t.zakat.methodLink}
            </Link>
          ),
        })}
      </p>
    </div>
  );
}
