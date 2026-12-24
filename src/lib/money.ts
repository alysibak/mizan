/** A sum in a currency. `locale` is a BCP 47 tag; the app itself uses en-CA. */

/**
 * Where a currency is spent, its language writes it its own way: rupees "Rs"
 * in Pakistan and grouped in lakhs in India ("₹12,34,567"), ringgit "RM",
 * naira "₦", shillings "Ksh". The app's English is Canada's, which knows them
 * only by their codes ("PKR 12,000"); so a sum in one of them is written as
 * English is where it is spent. French does the same for the Canadian dollar
 * and the Algerian and Tunisian dinars ("12 000 DA").
 *
 * Not other dollars: English keeps "US$" and "A$", so a Canadian never takes
 * a sum in another dollar for their own. Nor a country that writes numbers
 * with other marks, as South Africa's "R 1 234,50" or Switzerland's
 * "1'234.50" would among the app's own.
 */
const WRITTEN_WHERE_SPENT: Record<string, Record<string, string>> = {
  "en-CA": {
    INR: "en-IN",
    PKR: "en-PK",
    MYR: "en-MY",
    NGN: "en-NG",
    KES: "en-KE",
    GHS: "en-GH",
    TZS: "en-TZ",
    UGX: "en-UG",
    GMD: "en-GM",
    SLE: "en-SL",
    ZMW: "en-ZM",
    MWK: "en-MW",
    BWP: "en-BW",
    MUR: "en-MU",
    RWF: "en-RW",
  },
  "fr-FR": { CAD: "fr-CA", DZD: "fr-DZ", TND: "fr-TN" },
};

/**
 * The locale a sum in `currency` is written in: `locale`, or its language as
 * written where the currency is spent. For a sum in a currency other than the
 * account's, pass the account's: every sum on a screen is then written one
 * way, and "Rs" or "$" never stands for two currencies at once.
 */
export function moneyLocale(locale: string, currency: string): string {
  return WRITTEN_WHERE_SPENT[locale]?.[currency] ?? locale;
}

/**
 * Money as people write it: "$1,500", "$2,720.52". A whole amount drops its
 * ".00". `whole` rounds an estimate to whole money. `signed` writes a change
 * with its plus or minus: "+$300", "-$300". `home` is the account's
 * currency, for a sum in another one (see moneyLocale).
 */
export function formatMoney(
  amount: number,
  currency = "CAD",
  locale = "en-CA",
  { whole = false, signed = false, home }: { whole?: boolean; signed?: boolean; home?: string } = {},
): string {
  const value = whole ? Math.round(amount || 0) : amount || 0;
  const noCents = Math.abs(value - Math.round(value)) < 0.005;
  // Cents always show as two digits. Not the currency's own default: that
  // comes from the browser's data and has changed (newer data gives the
  // rupee none, which printed 419,896.80 as "419,896.8").
  const digits = noCents ? 0 : 2;
  try {
    const text = new Intl.NumberFormat(moneyLocale(locale, home ?? currency), {
      style: "currency",
      currency,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
      // A change shows its plus or minus the way the language writes it, so
      // right to left "+" and "-" sit on the same side of the number.
      signDisplay: signed ? "exceptZero" : "auto",
    }).format(noCents ? Math.round(value) : value);
    // A change's minus is a true minus sign, as the figures beside it write theirs.
    return signed ? text.replace("-", "\u2212") : text;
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
 * written as a true minus sign. `home` is as formatMoney's.
 */
export function moneyParts(
  amount: number,
  currency = "CAD",
  locale = "en-CA",
  { cents = "auto", home }: { cents?: "auto" | "always"; home?: string } = {},
): MoneyPart[] {
  const value = amount || 0;
  const noCents = cents === "auto" && Math.abs(value - Math.round(value)) < 0.005;
  const digits = noCents ? 0 : 2;
  let parts: Intl.NumberFormatPart[];
  try {
    parts = new Intl.NumberFormat(moneyLocale(locale, home ?? currency), {
      style: "currency",
      currency,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).formatToParts(noCents ? Math.round(value) : value);
  } catch {
    return [{ text: formatMoney(value, currency, locale, { home }), quiet: false }];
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
