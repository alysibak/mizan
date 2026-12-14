import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { loadReckoning } from "@/lib/reckoning";
import { accountText } from "@/lib/account-locale";
import { formatMoney, formatPercent } from "@/lib/money";
import { TOLA_NISAB_TOLAS, gramsText, nisabGrams, usesTolaNisab } from "@/lib/nisab";
import type { DuePhase } from "@/lib/giving-window";
import { fmt, localePath } from "@/i18n/config";
import type { AppMessages } from "@/i18n/app/en";
import { categoryWords, plural, withParts } from "@/i18n/app/formats";
import EstimateBanner from "@/components/EstimateBanner";
import CycleActions from "@/components/CycleActions";

function Row({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: string;
  sub?: string;
  accent?: "brass" | "danger" | "pine";
}) {
  return (
  <div className="flex items-baseline justify-between gap-4 py-2.5">
    <div>
      <p className="text-sm text-ink" dir="auto">{label}</p>
      {sub && <p className="text-xs text-sage">{sub}</p>}
    </div>
    <p
      className={
        "font-medium nums " +
        (accent === "brass"
          ? "text-brassDeep"
          : accent === "danger"
            ? "text-danger"
            : accent === "pine"
              ? "text-pine"
              : "text-ink")
      }
    >
      {value}
    </p>
  </div>
);
}

/** The nisab weight in the account's words: "85 g", or "7.5 tola, 87.48 g" for rupees and taka. */
function nisabWeight(t: AppMessages, metal: "gold" | "silver", currency: string, intl: string): string {
  const grams = gramsText(nisabGrams(currency)[metal], intl);
  return usesTolaNisab(currency)
    ? fmt(t.zakat.tolas, { tolas: gramsText(TOLA_NISAB_TOLAS[metal], intl), grams })
    : fmt(t.zakat.grams, { grams });
}

/** Where the year stands, as a sentence (duePhaseLabel's words, in the account's language). */
function phaseSentence(t: AppMessages, phase: DuePhase, hasZakatDay: boolean): string {
  if (phase === "indicative") return hasZakatDay ? t.zakat.phase.notYet : t.zakat.phase.noDay;
  return t.zakat.phase[phase];
}

export default async function ZakatPage() {
  const user = (await getCurrentUser())!;
  const {
    settings,
    assets: assetRows,
    result: r,
    phase,
    hawl,
    outstanding,
    latestFreeze,
    frozenThisCycle,
  } = await loadReckoning(user.id);
  const { locale, t, intl } = await accountText(settings.locale);
  const z = t.zakat;
  const c = settings.currency;
  const money = (amount: number) => formatMoney(amount, c, intl);
  const standard = settings.nisabStandard === "silver" ? "silver" : "gold";
  const intro = z.intro[`${standard}${settings.calendarBasis === "solar" ? "Solar" : "Lunar"}`];
  // The method page is English; other languages get the translated page of sources.
  const methodHref = locale === "en" ? "/method" : localePath(locale, "/sources");

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-serif text-3xl text-ink">{z.title}</h1>
        <p className="mt-2 text-sm text-sage">
          {withParts(intro, {
            settings: (
              <Link href="/settings#how-counted" className="text-pine hover:underline">
                {t.nav.settings}
              </Link>
            ),
          })}
        </p>
      </header>

      {assetRows.length === 0 ? (
        <div className="card border-dashed p-6 text-center">
          <p className="text-sm text-sage">{z.emptyBody}</p>
          <Link href="/assets" className="btn-primary mt-3">
            {z.emptyButton}
          </Link>
        </div>
      ) : (
        <>
          {/* Asset lines */}
          <section className="card p-5">
            <h2 className="font-serif text-lg text-ink">{z.step1}</h2>
            <div className="mt-2 divide-y divide-mist">
              {r.lines.map((line, i) => (
                <Row
                  key={i}
                  label={line.label}
                  sub={
                    categoryWords(t, line.category).label +
                    (line.zakatablePortion < 1
                      ? ` · ${fmt(z.portionOf, {
                          percent: formatPercent(line.zakatablePortion, 0, intl),
                          amount: money(line.amount),
                        })}`
                      : "")
                  }
                  value={money(line.zakatableAmount)}
                />
              ))}
            </div>
            <div className="mt-2 border-t border-ink/10 pt-2">
              <Row label={z.allCounts} value={money(r.grossZakatable)} />
            </div>
          </section>

          {/* Deductions and net */}
          <section className="card p-5">
            <h2 className="font-serif text-lg text-ink">{z.step2}</h2>
            {r.deductibleLiabilities > 0 ? (
              <div className="mt-2 divide-y divide-mist">
                <Row
                  label={z.debtsTakenOff}
                  value={"−" + money(r.deductibleLiabilities)}
                  accent="danger"
                />
                <Row label={z.afterDebts} value={money(r.netZakatable)} />
              </div>
            ) : (
              // Nothing to take off: no line of zeros.
              <p className="mt-2 text-base text-sage">
                {z.noDebts}{" "}
                <Link href="/assets#debts" className="text-pine underline underline-offset-2">
                  {z.addDebt}
                </Link>
              </p>
            )}
          </section>

          {/* Nisab comparison */}
          <section className="card p-5">
            <h2 className="font-serif text-lg text-ink">{z.step3}</h2>
            <div className="mt-2 divide-y divide-mist">
              <Row
                label={fmt(z.byGold, { weight: nisabWeight(t, "gold", c, intl) })}
                value={money(r.goldNisab)}
                accent={settings.nisabStandard === "gold" ? "brass" : undefined}
                sub={settings.nisabStandard === "gold" ? z.theOneYouUse : undefined}
              />
              <Row
                label={fmt(z.bySilver, { weight: nisabWeight(t, "silver", c, intl) })}
                value={money(r.silverNisab)}
                accent={settings.nisabStandard === "silver" ? "brass" : undefined}
                sub={settings.nisabStandard === "silver" ? z.theOneYouUse : undefined}
              />
            </div>
          </section>

          {/* Result */}
          <section
            className={
              "card border-2 p-6 " +
              (r.isDue ? "border-pine/40" : "border-mist")
            }
          >
            {r.isDue ? (
              <>
                <p className="eyebrow text-pine">{phase === "payable" ? z.due : z.soFar}</p>
                <p className="mt-1 font-serif text-4xl text-pine nums">{money(r.zakatDue)}</p>
                <p className="mt-2 text-sm text-sage">
                  {[
                    fmt(z.formula[r.basis === "solar" ? "solar" : "lunar"], {
                      net: money(r.netZakatable),
                      rate: formatPercent(r.rate, r.basis === "solar" ? 3 : 1, intl),
                    }),
                    phaseSentence(t, phase, Boolean(settings.hawlStartDate)),
                    phase === "indicative" && hawl ? plural(z.daysAway, hawl.remainingDays, intl) : null,
                    phase === "payable" && outstanding > 0
                      ? fmt(z.stillToGive, { amount: money(outstanding) })
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" ")}
                </p>
                <CycleActions
                  currency={c}
                  outstanding={outstanding}
                  phase={phase}
                  latestSnapshotId={latestFreeze?.id ?? null}
                  frozenThisCycle={frozenThisCycle}
                />
              </>
            ) : (
              <>
                <p className="eyebrow text-sage">{z.noneDue}</p>
                <p className="mt-1 font-serif text-2xl text-ink">{z.belowTitle}</p>
                <p className="mt-2 text-sm text-sage">
                  {fmt(z.short[standard], { amount: money(Math.abs(r.marginToNisab)) })}
                </p>
              </>
            )}
          </section>

          <p className="text-xs leading-relaxed text-sage">
            {withParts(z.estimate, {
              link: (
                <Link href={methodHref} className="text-pine hover:underline">
                  {z.methodLink}
                </Link>
              ),
            })}
          </p>
        </>
      )}
      <EstimateBanner />
    </div>
  );
}
