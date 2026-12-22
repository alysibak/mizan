import Link from "next/link";
import type { Liability } from "@/db/schema";
import type { AssetLine } from "@/lib/zakat";
import { sumCents, toCents } from "@/lib/money";
import type { AppMessages } from "@/i18n/app/en";
import { withParts } from "@/i18n/app/formats";
import { IconBox, IconCash, IconChart, IconGoldBar, IconOwed, IconReceipt, IconShop } from "@/components/icons";
import { Money } from "./Money";

type Kind = "cash" | "metals" | "investments" | "owed" | "business" | "other";

/** Each kind of holding, in the order people think of their money. */
const KINDS: { kind: Kind; categories: string[]; Icon: typeof IconCash }[] = [
  { kind: "cash", categories: ["cash", "bank"], Icon: IconCash },
  { kind: "metals", categories: ["gold", "silver", "jewellery"], Icon: IconGoldBar },
  { kind: "investments", categories: ["stocks_trading", "stocks_longterm", "crypto", "pension"], Icon: IconChart },
  { kind: "owed", categories: ["receivables"], Icon: IconOwed },
  { kind: "business", categories: ["business_inventory"], Icon: IconShop },
  { kind: "other", categories: ["other"], Icon: IconBox },
];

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
 */
export default function OwnSummary({
  lines,
  liabilities,
  currency,
  t,
  intl,
}: {
  lines: AssetLine[];
  liabilities: Pick<Liability, "label" | "amount" | "deductible">[];
  currency: string;
  t: AppMessages;
  intl: string;
}) {
  const o = t.home.own;
  const debts = liabilities.filter((l) => l.deductible !== false && l.amount > 0);
  const debtTotal = sumCents(debts.map((d) => d.amount));
  const known = new Set(KINDS.flatMap((k) => k.categories));
  const rows = KINDS.map(({ kind, categories, Icon }) => {
    const mine = lines.filter((l) => categories.includes(l.category) || (kind === "other" && !known.has(l.category)));
    return {
      kind,
      Icon,
      labels: mine.map((l) => l.label),
      counted: sumCents(mine.map((l) => l.zakatableAmount)),
      whole: sumCents(mine.map((l) => l.amount)),
    };
  }).filter((r) => r.labels.length > 0);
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
      <Link href="/assets" className="btn-ghost mt-4 w-full sm:w-auto">
        {o.update}
      </Link>
    </section>
  );
}
