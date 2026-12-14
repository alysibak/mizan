/** A sum in a currency. `locale` is a BCP 47 tag; the app itself uses en-CA. */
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
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
      // A change shows its plus or minus the way the language writes it, so
      // right to left "+" and "-" sit on the same side of the number.
      signDisplay: signed ? "exceptZero" : "auto",
    }).format(noCents ? Math.round(value) : value);
  } catch {
    const sign = signed && value > 0 ? "+" : "";
    return `${sign}${noCents ? Math.round(value) : value.toFixed(2)} ${currency}`;
  }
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
