import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { loadReckoning } from "@/lib/reckoning";
import { accountText } from "@/lib/account-locale";
import { amountParam, formatMoney, formatPercent, toCents } from "@/lib/money";
import type { DuePhase } from "@/lib/giving-window";
import { fmt, localePath } from "@/i18n/config";
import type { AppMessages } from "@/i18n/app/en";
import { categoryWords, nisabWeight, plural, withParts } from "@/i18n/app/formats";
import CycleActions from "@/components/CycleActions";
import { Money } from "@/components/home/Money";
import { IconCheckCircle } from "@/components/icons";
import { accountTitle } from "@/i18n/app/page-title";

export async function generateMetadata() {
  return accountTitle((t) => t.zakat.title);
}

/** Where the year stands, as a sentence (duePhaseLabel's words, in the account's language). */
function phaseSentence(t: AppMessages, phase: DuePhase, hasZakatDay: boolean): string {
  if (phase === "indicative") return hasZakatDay ? t.zakat.phase.notYet : t.zakat.phase.noDay;
  return t.zakat.phase[phase];
}

/** One ruled line of the working: words at the start, the figure at the end. */
function Line({
  label,
  detail,
  figure,
  strong = false,
  rule = "hair",
}: {
  label: React.ReactNode;
  detail?: React.ReactNode;
  figure?: React.ReactNode;
  strong?: boolean;
  /** A hairline between lines; a firm rule above a sum. */
  rule?: "hair" | "sum" | "none";
}) {
  const border = rule === "sum" ? "border-t border-ink/70" : rule === "hair" ? "border-t border-mist" : "";
  return (
    <div className={"flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-3 " + border}>
      <dt className="min-w-0 grow basis-[8rem]">
        <span className={"block break-words text-base " + (strong ? "font-semibold text-ink" : "text-ink")}>{label}</span>
        {detail ? <span className="block text-sm text-sage">{detail}</span> : null}
      </dt>
      {figure ? <dd className="ms-auto whitespace-nowrap text-end">{figure}</dd> : null}
    </div>
  );
}

/**
 * How the zakat is worked out, as a receipt: each thing that counts, less
 * the debts taken off, the minimum (nisab) it is checked against, then the
 * rate and the zakat. Every figure lines up in one column, cents and all.
 */
export default async function ZakatPage() {
  const user = (await getCurrentUser())!;
  const { settings, assets: assetRows, result: r, phase, hawl, outstanding, latestFreeze, frozenThisCycle } = await loadReckoning(user.id);
  const { locale, t, intl } = await accountText(settings.locale);
  const z = t.zakat;
  const c = settings.currency;
  const money = (amount: number, className = "font-serif text-lg font-medium text-ink") => (
    <Money amount={amount} currency={c} locale={intl} cents="always" className={className} />
  );
  const standard = settings.nisabStandard === "silver" ? "silver" : "gold";
  const intro = z.intro[`${standard}${settings.calendarBasis === "solar" ? "Solar" : "Lunar"}`];
  // The method page is English; other languages get the translated page of sources.
  const methodHref = locale === "en" ? "/method" : localePath(locale, "/sources");
  const rate = formatPercent(r.rate, r.basis === "solar" ? 3 : 1, intl);
  const heading = "pt-6 text-label font-semibold text-sage first:pt-4";
  const kindOf = (category: string, label: string) => {
    const kind = categoryWords(t, category).label;
    return kind.toLocaleLowerCase(intl) === label.trim().toLocaleLowerCase(intl) ? null : kind;
  };
  const nisabLine = (metal: "gold" | "silver") => {
    const used = standard === metal;
    return (
      <Line
        label={withParts(metal === "gold" ? z.byGold : z.bySilver, {
          weight: <span className="whitespace-nowrap">{nisabWeight(t, metal, c, intl)}</span>,
        })}
        detail={used ? <span className="font-semibold text-ink">{z.theOneYouUse}</span> : undefined}
        figure={money(metal === "gold" ? r.goldNisab : r.silverNisab, used ? undefined : "font-serif text-lg text-sage")}
      />
    );
  };
  const toGive = phase === "payable" && outstanding > 0;
  const status = r.isDue
    ? [
        phaseSentence(t, phase, Boolean(settings.hawlStartDate)),
        phase === "indicative" && hawl ? plural(z.daysAway, hawl.remainingDays, intl) : null,
        // What is left, once part is given; with nothing given it is the sum just above.
        toGive && toCents(outstanding) < toCents(r.zakatDue)
          ? fmt(z.stillToGive, { amount: formatMoney(outstanding, c, intl) })
          : null,
      ].filter((x): x is string => Boolean(x))
    : [];

  return (
    <div>
      <header>
        <h1 className="font-serif text-h1 text-ink md:text-h1-lg">{z.title}</h1>
        <p className="mt-2 max-w-prose text-base text-sage">
          {withParts(intro, {
            settings: (
              <Link href="/settings#how-counted" className="font-semibold text-pine hover:text-ink">
                {t.nav.settings}
              </Link>
            ),
          })}
        </p>
      </header>

      {assetRows.length === 0 ? (
        <div className="mt-8">
          <p className="max-w-prose text-base text-sage">{z.emptyBody}</p>
          <Link href="/assets/new" className="btn-primary mt-6 w-full sm:w-auto">
            {z.emptyButton}
          </Link>
        </div>
      ) : (
        <>
          {/* As narrow as a receipt, so each figure stays near its words. */}
          <div className="card mt-8 px-4 pb-4 sm:px-6 md:max-w-2xl">
            <h2 className={heading}>{z.step1}</h2>
            <dl>
              {r.lines.map((line, i) => (
                <Line
                  key={i}
                  rule={i === 0 ? "none" : "hair"}
                  label={<bdi>{line.label}</bdi>}
                  detail={[
                    // The kind, unless the name already says it.
                    kindOf(line.category, line.label),
                    line.zakatablePortion < 1
                      ? fmt(z.portionOf, {
                          percent: formatPercent(line.zakatablePortion, 0, intl),
                          amount: formatMoney(line.amount, c, intl),
                        })
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                  figure={money(line.zakatableAmount)}
                />
              ))}
              <Line rule="sum" strong label={z.allCounts} figure={money(r.grossZakatable)} />
            </dl>

            <h2 className={heading}>{z.step2}</h2>
            {r.deductibleLiabilities > 0 ? (
              <dl>
                <Line rule="none" label={z.debtsTakenOff} figure={money(-r.deductibleLiabilities)} />
                <Line rule="sum" strong label={z.afterDebts} figure={money(r.netZakatable)} />
              </dl>
            ) : (
              // Nothing to take off: no line of zeros.
              <p className="py-3 text-base text-sage">
                {z.noDebts}{" "}
                <Link href="/assets/new?kind=debt" className="font-semibold text-pine hover:text-ink">
                  {z.addDebt}
                </Link>
              </p>
            )}

            <h2 className={heading}>{z.step3}</h2>
            <dl>
              {/* The one used first. */}
              {standard === "gold" ? nisabLine("gold") : nisabLine("silver")}
              {standard === "gold" ? nisabLine("silver") : nisabLine("gold")}
            </dl>
            {r.isDue ? (
              <p className="flex items-start gap-2 border-t border-mist py-3 text-label font-semibold text-gain">
                <IconCheckCircle className="mt-px h-5 w-5 shrink-0" />
                {t.home.balance.above}
              </p>
            ) : (
              <p className="border-t border-mist py-3 text-base text-sage">
                <span className="block text-label font-semibold text-warn">{z.belowTitle}</span>
                {fmt(z.short[standard], { amount: formatMoney(Math.abs(r.marginToNisab), c, intl) })}
              </p>
            )}

            {/* The rate, then the zakat: the sum the receipt comes to. */}
            {r.isDue ? (
              <p className="border-t border-mist py-3 text-base text-ink">
                {withParts(z.formula[r.basis === "solar" ? "solar" : "lunar"], {
                  net: money(r.netZakatable, "whitespace-nowrap font-serif font-medium text-ink"),
                  rate: <span className="whitespace-nowrap font-serif font-medium text-ink nums">{rate}</span>,
                })}
              </p>
            ) : null}
            <dl>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t-[3px] border-double border-ink pb-1 pt-3">
                <dt className="text-label font-semibold text-ink">{r.isDue ? (phase === "payable" ? z.due : z.soFar) : z.noneDue}</dt>
                <dd className="ms-auto whitespace-nowrap">
                  {money(r.zakatDue, "font-serif text-[2rem] font-medium leading-tight text-ink")}
                </dd>
              </div>
            </dl>
          </div>

          {status.length ? <p className="mt-4 max-w-prose text-base text-sage">{status.join(" ")}</p> : null}
          {toGive ? (
            // The words above say how much; the button only notes it, filled in.
            <Link href={`/giving?type=zakat&amount=${amountParam(outstanding)}`} className="btn-primary mt-4">
              {t.statement.noteGiven}
            </Link>
          ) : (
            <CycleActions
              currency={c}
              outstanding={outstanding}
              phase={phase}
              latestSnapshotId={latestFreeze?.id ?? null}
              frozenThisCycle={frozenThisCycle}
            />
          )}

          <div className="mt-10 border-t border-mist pt-4">
            <p className="max-w-prose text-sm text-sage">
              {withParts(z.estimate, {
                link: (
                  <Link href={methodHref} className="font-semibold text-pine hover:text-ink">
                    {z.methodLink}
                  </Link>
                ),
              })}
            </p>
          </div>
        </>
      )}
    </div>
  );
}
