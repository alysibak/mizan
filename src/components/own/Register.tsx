import Link from "next/link";
import type { Asset, Liability } from "@/db/schema";
import { formatMoney, sumCents, toCents } from "@/lib/money";
import { readableDay } from "@/lib/dates";
import { STALE_AFTER_DAYS, agoWords } from "@/lib/updated";
import { fmt } from "@/i18n/config";
import type { AppMessages } from "@/i18n/app/en";
import { categoryWords, withParts } from "@/i18n/app/formats";
import type { Madhhab } from "@/lib/madhhab";
import { Money } from "@/components/home/Money";
import { LineIcon, byKind } from "./kinds";

export type RegisterAsset = Pick<
  Asset,
  | "id"
  | "category"
  | "label"
  | "amount"
  | "zakatablePortion"
  | "hawlStartDate"
  | "grams"
  | "purity"
  | "metal"
  | "foreignCurrency"
  | "foreignAmount"
  | "fxRate"
> & { days: number | null };

export type RegisterDebt = Pick<
  Liability,
  "id" | "label" | "amount" | "deductible"
> & { days: number | null };

/**
 * "US$1,000.00 @ 1.3725": a holding kept in another currency, at the person's
 * own rate, written as the account's own sums are (`home` is its currency).
 */
export function foreignNote(
  a: Pick<Asset, "foreignCurrency" | "foreignAmount" | "fxRate">,
  intl: string,
  home: string,
): string | null {
  if (!a.foreignCurrency || a.foreignAmount == null || !a.fxRate) return null;
  const rate = new Intl.NumberFormat(intl, { maximumFractionDigits: 6 }).format(
    a.fxRate,
  );
  return `${formatMoney(a.foreignAmount, a.foreignCurrency, intl, { home })} @ ${rate}`;
}

/** "20 g × 91.6% gold": a metal valued by its weight at today's price. */
export function weightNote(
  a: Pick<Asset, "grams" | "purity" | "metal" | "category">,
  t: AppMessages,
  intl: string,
): string | null {
  if (!a.grams) return null;
  const purity = a.purity ?? 1;
  const metal = (a.metal ?? a.category) === "silver" ? "silver" : "gold";
  const number = new Intl.NumberFormat(intl, {
    maximumFractionDigits: 3,
    useGrouping: false,
  });
  return fmt(t.assets.weight[metal], {
    grams: number.format(a.grams),
    purity: number.format(Math.round(purity * 1000) / 10),
  });
}

/** "Updated 3 days ago", or nothing for a figure from before Mizan kept the day. */
export function updatedNote(
  days: number | null,
  t: AppMessages,
  intl: string,
): string | null {
  return days == null
    ? null
    : fmt(t.assets.updated, { when: agoWords(days, intl) });
}

/** "Updated 4 months ago", marked when the figure is old enough to go through again. */
function updatedPiece(days: number | null, t: AppMessages, intl: string): React.ReactNode {
  const note = updatedNote(days, t, intl);
  return note && days !== null && days >= STALE_AFTER_DAYS ? <span className="font-semibold text-warn">{note}</span> : note;
}

/** A detail line's pieces, one after another, each kept whole in its own direction. */
function pieces(parts: React.ReactNode[]) {
  return parts
    .filter((p) => p !== null && p !== undefined && p !== false && p !== "")
    .map((p, i) => (
      <span key={i}>
        {i ? " · " : null}
        <bdi>{p}</bdi>
      </span>
    ));
}

/**
 * What you own as a register: holdings grouped by kind, each kind with its
 * subtotal, then debts as negatives. Every line opens its own page to change
 * or remove it. A line's figure is what it is worth; when only part of it
 * counts for zakat, what counts is under it.
 */
export default function Register({
  assets,
  debts,
  currency,
  madhhab,
  t,
  intl,
  dates,
  locale,
  highlight = null,
}: {
  assets: RegisterAsset[];
  debts: RegisterDebt[];
  currency: string;
  madhhab: Madhhab;
  t: AppMessages;
  intl: string;
  dates: string;
  locale: string;
  /** The line just added or changed, marked until the next visit. */
  highlight?: string | null;
}) {
  const a = t.assets;
  const groups = byKind(assets);
  const takenOff = debts.filter((d) => d.deductible);
  const debtTotal = sumCents(debts.map((d) => d.amount));
  const takenOffTotal = sumCents(takenOff.map((d) => d.amount));
  // Every figure shows its cents once any does, so each column lines up.
  const cents = [
    ...assets.map((x) => x.amount),
    ...assets.map((x) => x.amount * x.zakatablePortion),
    ...debts.map((d) => d.amount),
  ].some((n) => Math.abs(n - Math.round(n)) >= 0.005)
    ? "always"
    : "auto";
  const money = (n: number, className = "") => (
    <Money
      amount={n}
      currency={currency}
      locale={intl}
      cents={cents}
      className={className}
    />
  );

  // With large text or a narrow screen, a figure that no longer fits beside
  // its name moves under it, to the end, rather than squeezing the words.
  // A group of one line has no sum of its own: the line's figure says it.
  const head = (
    id: string,
    name: string,
    lines: number,
    figure: React.ReactNode,
    under: React.ReactNode,
  ) => (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 px-4 sm:px-5">
      <h2 id={id} className="text-label font-semibold text-sage">
        {name}
      </h2>
      {lines > 1 ? (
        <p className="ms-auto text-end">
          {figure}
          {under ? (
            <span className="block text-sm text-sage">{under}</span>
          ) : null}
        </p>
      ) : null}
    </div>
  );
  const rowClass = (id: string) =>
    "row flex flex-wrap gap-y-1 px-4 sm:px-5" +
    (id === highlight ? " bg-pine/[0.06]" : "");
  // The pictogram and the words stay together; the figure keeps to the end.
  const words = "flex min-w-0 grow basis-[8rem] items-center gap-4";

  return (
    <div className="space-y-8">
      {groups.map(({ kind, items }) => {
        // Where a kind's categories count differently (jewellery you wear, shares
        // you keep), each line says its own; elsewhere the heading says it.
        const mixed = kind === "metals" || kind === "investments";
        const whole = sumCents(items.map((x) => x.amount));
        const counted = sumCents(
          items.map((x) => x.amount * x.zakatablePortion),
        );
        return (
          <section key={kind} aria-labelledby={`kind-${kind}`}>
            {head(
              `kind-${kind}`,
              t.home.own[kind],
              items.length,
              money(
                whole,
                "whitespace-nowrap font-serif text-lg font-medium text-ink",
              ),
              toCents(counted) !== toCents(whole)
                ? withParts(a.counted, { amount: money(counted) })
                : null,
            )}
            <ul className="card mt-2 overflow-hidden">
              {items.map((x) => {
                const kindName = categoryWords(t, x.category, madhhab).label;
                // The kind is said only when the heading and the name do not already say it.
                const same =
                  !mixed ||
                  kindName.toLocaleLowerCase(locale) ===
                    x.label.trim().toLocaleLowerCase(locale);
                const part =
                  x.zakatablePortion < 1 ? x.amount * x.zakatablePortion : null;
                return (
                  <li
                    key={x.id}
                    id={`line-${x.id}`}
                    className="border-b border-mist last:border-b-0"
                  >
                    <Link href={`/assets/${x.id}`} className={rowClass(x.id)}>
                      <span className={words}>
                        <LineIcon
                          category={x.category}
                          className="h-6 w-6 shrink-0 text-sage"
                        />
                        <span className="min-w-0">
                          <span className="row-title break-words">
                            <bdi>{x.label}</bdi>
                          </span>
                          <span className="row-detail whitespace-normal">
                            {pieces([
                              same ? null : kindName,
                              weightNote(x, t, intl) ?? foreignNote(x, intl, currency),
                              x.hawlStartDate
                                ? fmt(a.reminderOn, {
                                    date: readableDay(x.hawlStartDate, dates),
                                  })
                                : null,
                              updatedPiece(x.days, t, intl),
                            ])}
                          </span>
                        </span>
                      </span>
                      <span className="ms-auto text-end">
                        {money(x.amount, "row-figure block whitespace-nowrap")}
                        {part != null ? (
                          <span className="block text-sm text-sage">
                            {part > 0
                              ? withParts(a.counted, { amount: money(part) })
                              : a.notCounted}
                          </span>
                        ) : null}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      {debts.length ? (
        <section aria-labelledby="kind-debts">
          {head(
            "kind-debts",
            t.home.own.debts,
            debts.length,
            money(
              -debtTotal,
              "whitespace-nowrap font-serif text-lg font-medium text-ink",
            ),
            toCents(takenOffTotal) !== toCents(debtTotal)
              ? withParts(a.takenOffAmount, { amount: money(takenOffTotal) })
              : null,
          )}
          <ul className="card mt-2 overflow-hidden">
            {debts.map((d) => (
              <li
                key={d.id}
                id={`line-${d.id}`}
                className="border-b border-mist last:border-b-0"
              >
                <Link href={`/assets/${d.id}`} className={rowClass(d.id)}>
                  <span className={words}>
                    <LineIcon
                      category={null}
                      className="h-6 w-6 shrink-0 text-sage"
                    />
                    <span className="min-w-0">
                      <span className="row-title break-words">
                        <bdi>{d.label}</bdi>
                      </span>
                      <span className="row-detail whitespace-normal">
                        {pieces([
                          d.deductible ? a.takenOff : a.notTakenOff,
                          updatedPiece(d.days, t, intl),
                        ])}
                      </span>
                    </span>
                  </span>
                  {money(
                    -d.amount,
                    "row-figure ms-auto block whitespace-nowrap" +
                      (d.deductible ? "" : " text-sage"),
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
