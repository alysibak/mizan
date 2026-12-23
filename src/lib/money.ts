/** A sum in a currency. `locale` is a BCP 47 tag; the app itself uses en-CA. */

/** Languages written right to left, by their BCP 47 language subtag. */
const RIGHT_TO_LEFT = /^(ar|ckb|dv|fa|he|ps|sd|ug|ur|yi)(-|$)/i;

/**
 * Money as people write it: "$1,500", "$2,720.52". A whole amount drops its
 * ".00". `whole` rounds an estimate to whole money. `signed` writes a change
 * with its plus or minus: "+$300", "-$300".
 */
export function formatMoney(
  amount: number,
  currency = "CAD",
  locale = "en-CA",
  { whole = false, signed = false }: { whole?: boolean; signed?: boolean } = {},
): string {
  const value = whole ? Math.round(amount || 0) : amount || 0;
  const noCents = Math.abs(value - Math.round(value)) < 0.005;
  // Cents always show as two digits. Not the currency's own default: that
  // comes from the browser's data and has changed (newer data gives the
  // rupee none, which printed 419,896.80 as "419,896.8").
  const digits = noCents ? 0 : 2;
  try {
    const parts = new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
      // A change shows its plus or minus the way the language writes it, so
      // right to left "+" and "-" sit on the same side of the number.
      signDisplay: signed ? "exceptZero" : "auto",
    }).formatToParts(noCents ? Math.round(value) : value);
    // Right to left, a currency written after the amount, as Arabic writes
    // "1,500 CA$", would come apart as "$CA": keep it whole in its own
    // direction, as moneyParts does for a figure set in pieces.
    const rtl = RIGHT_TO_LEFT.test(locale);
    let seenDigit = false;
    let text = "";
    for (const p of parts) {
      if (p.type === "integer" || p.type === "fraction") seenDigit = true;
      text += rtl && p.type === "currency" && seenDigit ? `\u2068${p.value}\u2069` : p.value;
    }
    return text;
  } catch {
    const sign = signed && value > 0 ? "+" : "";
    return `${sign}${noCents ? Math.round(value) : value.toFixed(2)} ${currency}`;
  }
}

/** A piece of a written sum: the whole amount, or the quieter currency and cents. */
export interface MoneyPart {
  text: string;
  quiet: boolean;
  /**
   * A currency written after the amount, kept whole in its own direction: in
   * right-to-left text "CA$" would otherwise come apart as "$CA". Written
   * before the amount, it stays in one run with it ("CA$558.01" in Urdu).
   */
  isolate?: boolean;
}

/**
 * formatMoney's words in pieces, so a figure can set the currency and the
 * cents quieter than the whole amount: "$" "558" ".01". With `cents: "always"`
 * a whole amount keeps its ".00", so a column of sums lines up. A minus is
 * written as a true minus sign.
 */
export function moneyParts(
  amount: number,
  currency = "CAD",
  locale = "en-CA",
  { cents = "auto" }: { cents?: "auto" | "always" } = {},
): MoneyPart[] {
  const value = amount || 0;
  const noCents = cents === "auto" && Math.abs(value - Math.round(value)) < 0.005;
  const digits = noCents ? 0 : 2;
  let parts: Intl.NumberFormatPart[];
  try {
    parts = new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).formatToParts(noCents ? Math.round(value) : value);
  } catch {
    return [{ text: formatMoney(value, currency, locale), quiet: false }];
  }
  const out: MoneyPart[] = [];
  for (const p of parts) {
    // A true minus, the width of a plus, rather than a hyphen.
    if (p.type === "minusSign") p.value = "\u2212";
    const quiet =
      p.type === "currency" || p.type === "decimal" || p.type === "fraction" || (p.type === "literal" && /\s/.test(p.value));
    if (p.type === "currency" && out.some((o) => /\d/.test(o.text))) {
      out.push({ text: p.value, quiet, isolate: true });
      continue;
    }
    const last = out[out.length - 1];
    if (last && last.quiet === quiet && !last.isolate) last.text += p.value;
    else out.push({ text: p.value, quiet });
  }
  return out;
}

export function formatPercent(fraction: number, digits = 1, locale?: string): string {
  if (!Number.isFinite(fraction)) return "n/a";
  if (!locale) return `${(fraction * 100).toFixed(digits)}%`;
  return new Intl.NumberFormat(locale, {
    style: "percent",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(fraction);
}

/** Round to the nearest cent. Money that is paid or recorded is always in cents. */
export function toCents(amount: number): number {
  if (!Number.isFinite(amount)) return 0;
  return Math.round(amount * 100) / 100;
}

/**
 * Add money in whole cents, so a long list of entries like 0.1 + 0.2 sums to
 * exactly 0.3 rather than drifting by fractions of a cent.
 */
export function sumCents(values: Iterable<number>): number {
  let cents = 0;
  for (const v of values) cents += Math.round((Number.isFinite(v) ? v : 0) * 100);
  return cents / 100;
}

/**
 * An amount for a prefilled form field or query string. Always two decimals,
 * so it passes `step="0.01"` validation in the giving form.
 */
export function amountParam(amount: number): string {
  return toCents(amount).toFixed(2);
}
