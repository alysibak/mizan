import type { CSSProperties } from "react";
import { Money } from "@/components/home/Money";
import { moneyParts } from "@/lib/money";

/**
 * One ruled line of a document (a statement, a kept year): the words at the
 * start, the figure at the end, a hairline between lines and a firm rule
 * above a sum. A long name keeps its line and the figure moves under it.
 */
export function RuledLine({
  label,
  value,
  detail,
  rule = "hair",
  strong = false,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  detail?: React.ReactNode;
  /** A hairline between lines; a firm rule above a sum; none for the first. */
  rule?: "hair" | "sum" | "none";
  strong?: boolean;
}) {
  const border = rule === "sum" ? "border-t border-ink/70" : rule === "hair" ? "border-t border-mist" : "";
  const words = strong ? "font-semibold text-ink" : "text-ink";
  return (
    <div className={"flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-3 " + border}>
      <dt className="min-w-0 grow basis-[8rem]">
        <span className={"block break-words text-base " + words}>{label}</span>
        {detail ? <span className="block text-sm text-sage">{detail}</span> : null}
      </dt>
      <dd className={"ms-auto text-end text-base " + words}>{value}</dd>
    </div>
  );
}

/**
 * The sum a document comes to, under a double rule, its figure the largest
 * on the sheet. The line is the measure its TotalSum fits itself to.
 */
export function TotalLine({ label, value }: { label: React.ReactNode; value: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t-[3px] border-double border-ink pb-1 pt-3 [container-type:inline-size]">
      <dt className="text-label font-semibold text-ink">{label}</dt>
      <dd className="ms-auto text-end">{value}</dd>
    </div>
  );
}

/** How wide a sum sets, in ems: a little over Newsreader's figures, so it always fits. */
function sumEms(text: string): number {
  let w = 0.2;
  for (const ch of text) {
    if (/\d/.test(ch)) w += 0.63;
    else if (/[\u200e\u200f\u061c\u2068\u2069]/.test(ch)) w += 0;
    else if (/[.,'’]/.test(ch)) w += 0.24;
    else if (/\s/.test(ch)) w += 0.21;
    else w += 0.74;
  }
  return w;
}

/**
 * The figure of a TotalLine: as large as a heading, and never wider than its
 * line. A long sum, a narrow phone or very large text steps it down to fit,
 * as a panel's big figure does (.figure-fit), rather than run off the page.
 */
export function TotalSum({ amount, currency, locale }: { amount: number; currency: string; locale: string }) {
  const text = moneyParts(amount, currency, locale, { cents: "always" })
    .map((p) => p.text)
    .join("");
  return (
    <span style={{ "--sum-em": sumEms(text).toFixed(2) } as CSSProperties}>
      <Money
        amount={amount}
        currency={currency}
        locale={locale}
        cents="always"
        className="whitespace-nowrap font-serif text-[length:min(2rem,calc(100cqi/var(--sum-em)))] font-medium leading-tight text-ink"
      />
    </span>
  );
}

/** The sheet a document is ruled on: a card on screen, the page itself on paper. */
export const SHEET =
  "rounded-card border border-mist bg-surface px-4 pb-5 sm:px-6 print:rounded-none print:border-0 print:px-0 [&>section:first-child>h2]:pt-5";

/** A section's heading on the sheet: quiet, as the receipt's are. */
export const SHEET_HEADING = "pt-8 pb-1 text-label font-semibold text-sage";
