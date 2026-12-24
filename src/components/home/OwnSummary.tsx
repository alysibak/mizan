import Link from "next/link";
import type { Liability } from "@/db/schema";
import type { AssetLine } from "@/lib/zakat";
import { sumCents, toCents } from "@/lib/money";
import type { AppMessages } from "@/i18n/app/en";
import { withParts } from "@/i18n/app/formats";
import { IconReceipt } from "@/components/icons";
import { byKind } from "@/components/own/kinds";
import { fmt } from "@/i18n/config";
import { agoWords } from "@/lib/updated";
import { Money } from "./Money";

/** The names, one after another, each kept whole in its own direction. */
function names(labels: string[]) {
  return labels.map((label, i) => (
    <span key={i}>
      {i ? " · " : null}
      <bdi>{label}</bdi>
    </span>
  ));
}

/**
 * What you own, summed by kind: one line each, what counts for zakat at the
 * end (and the whole, when only part of it counts), and debts taken off. What
 * counts in all is the balance line's, just above. Each line opens What I own.
 * When no figure has been touched for months, it says when they were last
 * updated, and the update becomes the thing to do. When every figure is from
 * today, there is nothing to update, and it does not ask.
 */
export default function OwnSummary({
  lines,
  liabilities,
  staleDays = null,
  update = true,
  currency,
  t,
  intl,
}: {
  lines: AssetLine[];
  liabilities: Pick<Liability, "label" | "amount" | "deductible">[];
  /** Days since any figure was entered or confirmed, when that is long enough to say so. */
  staleDays?: number | null;
  /** Offer Update your figures: not when every figure was entered or confirmed today. */
  update?: boolean;
  currency: string;
  t: AppMessages;
  intl: string;
}) {
  const o = t.home.own;
  const debts = liabilities.filter((l) => l.deductible !== false && l.amount > 0);
  const debtTotal = sumCents(debts.map((d) => d.amount));
  const rows = byKind(lines).map(({ kind, Icon, items }) => ({
    kind,
    Icon,
    labels: items.map((l) => l.label),
    counted: sumCents(items.map((l) => l.zakatableAmount)),
    whole: sumCents(items.map((l) => l.amount)),
  }));
  // Every figure shows its cents once any does, so the column lines up.
  const cents = [...rows.flatMap((r) => [r.counted, r.whole]), debtTotal].some((n) => Math.abs(n - Math.round(n)) >= 0.005)
    ? "always"
    : "auto";
  const money = (n: number, className = "") => <Money amount={n} currency={currency} locale={intl} cents={cents} className={className} />;

  return (
    <section aria-labelledby="own-title">
      <h2 id="own-title" className="font-serif text-h2 text-ink">
        {o.title}
      </h2>
      <div className="card mt-3 overflow-hidden">
        <ul>
          {rows.map(({ kind, Icon, labels, counted, whole }) => (
            <li key={kind} className="border-b border-mist last:border-b-0">
              <Link href="/assets" className="row px-4 sm:px-5">
                <Icon />
                <span className="min-w-0">
                  <span className="row-title">{o[kind]}</span>
                  <span className="row-detail line-clamp-2 whitespace-normal">{names(labels)}</span>
                </span>
                <span className="text-end">
                  {money(counted, "row-figure block")}
                  {toCents(whole) !== toCents(counted) ? (
                    <span className="block text-sm text-sage">{withParts(o.of, { amount: money(whole) })}</span>
                  ) : null}
                </span>
              </Link>
            </li>
          ))}
          {debts.length ? (
            <li className="border-b border-mist last:border-b-0">
              <Link href="/assets" className="row px-4 sm:px-5">
                <IconReceipt />
                <span className="min-w-0">
                  <span className="row-title">{o.debts}</span>
                  <span className="row-detail line-clamp-2 whitespace-normal">{names(debts.map((d) => d.label))}</span>
                </span>
                {money(-debtTotal, "row-figure block")}
              </Link>
            </li>
          ) : null}
        </ul>
      </div>
      {staleDays !== null ? (
        <p id="own-stale" className="mt-4 text-base text-ink">
          {fmt(o.stale, { ago: agoWords(staleDays, intl) })}
        </p>
      ) : null}
      {/* Straight into the update, one figure at a time: the thing to do once the figures are old. */}
      {update ? (
        <Link
          href="/assets/update"
          className={(staleDays !== null ? "btn-primary mt-3" : "btn-ghost mt-4") + " w-full sm:w-auto"}
          aria-describedby={staleDays !== null ? "own-stale" : undefined}
        >
          {o.update}
        </Link>
      ) : null}
    </section>
  );
}
