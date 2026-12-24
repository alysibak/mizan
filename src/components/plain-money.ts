import { formatMoney, moneyLocale } from "@/lib/money";

const FSI = "\u2068";
const PDI = "\u2069";
/** The account's right-to-left languages. */
const RTL = /^(ar|ur)\b/i;

/**
 * A sum as plain words, for a sentence, a button or an <option>, none of
 * which can hold <bdi>. Right to left, where the currency follows the number
 * ("1,500 CA$"), it is isolated the way Money isolates it, so it reads "CA$"
 * and never "$CA". Otherwise the words are exactly formatMoney's, `home` too.
 */
export function plainMoney(
  amount: number,
  currency: string,
  locale: string,
  { signed = false, home }: { signed?: boolean; home?: string } = {},
): string {
  if (!RTL.test(locale)) return formatMoney(amount, currency, locale, { signed, home });
  const value = amount || 0;
  const noCents = Math.abs(value - Math.round(value)) < 0.005;
  const digits = noCents ? 0 : 2;
  try {
    const parts = new Intl.NumberFormat(moneyLocale(locale, home ?? currency), {
      style: "currency",
      currency,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
      signDisplay: signed ? "exceptZero" : "auto",
    }).formatToParts(noCents ? Math.round(value) : value);
    let afterNumber = false;
    return parts
      .map((p) => {
        if (p.type === "integer") afterNumber = true;
        // A change's minus is a true minus sign, as formatMoney writes it.
        if (p.type === "minusSign" && signed) return "\u2212";
        return p.type === "currency" && afterNumber ? FSI + p.value + PDI : p.value;
      })
      .join("");
  } catch {
    return formatMoney(amount, currency, locale, { signed, home });
  }
}
