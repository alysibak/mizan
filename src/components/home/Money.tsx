import { Fragment, type CSSProperties } from "react";
import { moneyParts } from "@/lib/money";

/**
 * A sum as Mizan writes it, with the currency and the cents a step quieter
 * than the whole amount. Figures are tabular, so a column of them lines up.
 */
export function Money({
  amount,
  currency,
  locale,
  cents = "auto",
  quiet = "text-sage",
  className = "",
}: {
  amount: number;
  currency: string;
  locale: string;
  cents?: "auto" | "always";
  /** The class of the quieter parts. */
  quiet?: string;
  className?: string;
}) {
  return (
    <span className={("nums " + className).trim()}>
      {moneyParts(amount, currency, locale, { cents }).map((p, i) =>
        p.quiet ? (
          <span key={i} className={quiet}>
            {p.isolate ? <bdi>{p.text}</bdi> : p.text}
          </span>
        ) : (
          <Fragment key={i}>{p.text}</Fragment>
        ),
      )}
    </span>
  );
}

/**
 * How wide a piece of a figure sets, in ems: measured for Newsreader's
 * semibold tabular figures at its largest optical size.
 */
function ems(text: string): number {
  let w = 0;
  for (const ch of text) {
    if (/\d/.test(ch)) w += 0.63;
    else if (/[\u200e\u200f\u061c]/.test(ch)) w += 0;
    else if (/[.,'’]/.test(ch)) w += 0.24;
    else if (/\s/.test(ch)) w += 0.21;
    else w += 0.74;
  }
  return w;
}

/**
 * The one figure that matters most on a screen: the whole amount large, the
 * currency and cents at 0.55em on the same baseline. A long sum on a narrow
 * phone steps down in size to stay on one line (see .figure-fit).
 */
export function BigFigure({ amount, currency, locale }: { amount: number; currency: string; locale: string }) {
  const parts = moneyParts(amount, currency, locale);
  const width = parts.reduce((w, p) => w + ems(p.text) * (p.quiet ? 0.55 : 1), 0.2);
  return (
    <span className="figure figure-fit block whitespace-nowrap leading-[0.9]" style={{ "--figure-em": width.toFixed(2) } as CSSProperties}>
      {parts.map((p, i) =>
        p.quiet ? (
          <span key={i} className="figure-quiet">
            {p.isolate ? <bdi>{p.text}</bdi> : p.text}
          </span>
        ) : (
          <Fragment key={i}>{p.text}</Fragment>
        ),
      )}
    </span>
  );
}
