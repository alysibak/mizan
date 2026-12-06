// Nisab: the minimum threshold of wealth at which zakat becomes due.
//
// Two prophetic standards exist, expressed in weights of precious metal:
//   gold:   85 grams  (20 mithqal / dinars)
//   silver: 595 grams (200 dirhams)
//
// The two are no longer equal in value. Many contemporary scholars recommend
// the silver standard because it is lower, so more people reach it and more is
// given to those in need. Others follow the gold standard. Mizan makes the
// choice explicit and shows both, rather than deciding for you.

export const NISAB_GOLD_GRAMS = 85;
export const NISAB_SILVER_GRAMS = 595;

// In Pakistan, India and Bangladesh nisab is announced by the tola: 52.5 tola
// of silver and 7.5 tola of gold, which mosques, banks and Pakistan's State
// Bank give as 612.36 g and 87.48 g. The two are conversions of the same 200
// dirhams and 20 mithqal by different weights of the dirham; Mizan uses the
// one people there hear from their own mosque, so the answer matches it.
export const TOLA_NISAB_TOLAS = { silver: 52.5, gold: 7.5 } as const;
export const TOLA_NISAB_GRAMS = { silver: 612.36, gold: 87.48 } as const;
export const TOLA_NISAB_CURRENCIES: readonly string[] = ["PKR", "INR", "BDT"];

export interface NisabWeights {
  silver: number;
  gold: number;
}

/** Whether nisab in this currency is reckoned by the tola weights. */
export function usesTolaNisab(currency?: string | null): boolean {
  return Boolean(currency && TOLA_NISAB_CURRENCIES.includes(currency.toUpperCase()));
}

/** The weights of silver and gold, in grams, that nisab is for this currency. */
export function nisabGrams(currency?: string | null): NisabWeights {
  return usesTolaNisab(currency)
    ? { silver: TOLA_NISAB_GRAMS.silver, gold: TOLA_NISAB_GRAMS.gold }
    : { silver: NISAB_SILVER_GRAMS, gold: NISAB_GOLD_GRAMS };
}

/** A weight as a page writes it: 595, or 612.36 (612,36 in French). */
export function gramsText(grams: number, intl: string): string {
  return new Intl.NumberFormat(intl, { maximumFractionDigits: 2 }).format(grams);
}

/**
 * The weight, for the English pages: "595 g", or "52.5 tola, 612.36 g" where
 * nisab is reckoned by the tola.
 */
export function nisabWeightLabel(metal: "silver" | "gold", currency?: string | null): string {
  const grams = nisabGrams(currency)[metal];
  return usesTolaNisab(currency) ? `${TOLA_NISAB_TOLAS[metal]} tola, ${grams} g` : `${grams} g`;
}

export type NisabStandard = "gold" | "silver";

export interface MetalPrices {
  /** Price of one gram of gold in the user's currency. */
  goldPricePerGram: number;
  /** Price of one gram of silver in the user's currency. */
  silverPricePerGram: number;
}

export function goldNisabValue(prices: MetalPrices, currency?: string | null): number {
  return nisabGrams(currency).gold * prices.goldPricePerGram;
}

export function silverNisabValue(prices: MetalPrices, currency?: string | null): number {
  return nisabGrams(currency).silver * prices.silverPricePerGram;
}

export function nisabValue(
  standard: NisabStandard,
  prices: MetalPrices,
  currency?: string | null,
): number {
  return standard === "gold"
    ? goldNisabValue(prices, currency)
    : silverNisabValue(prices, currency);
}
