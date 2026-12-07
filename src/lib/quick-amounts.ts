/**
 * Amounts to tap for someone who does not know a figure: the same few sizes
 * in every currency, from what a US dollar is worth in it, rounded to the kind
 * of number people say (1, 2 or 5 and noughts). A tap is kept as a guess, so
 * the answer says which figures to check.
 */

/** In US dollars, for each question that asks for an amount of money. */
export const ROUGH_DOLLARS = {
  cash: [100, 500, 2_000, 10_000],
  bank: [1_000, 5_000, 20_000, 50_000],
  debts: [100, 500, 2_000, 10_000],
} as const;

export type RoughStep = keyof typeof ROUGH_DOLLARS;

export const isRoughStep = (step: string): step is RoughStep =>
  Object.prototype.hasOwnProperty.call(ROUGH_DOLLARS, step);

/**
 * Roughly what a gram of gold costs in US dollars, to size the amounts when
 * the exchange rate itself is not at hand (prices typed by hand, or kept from
 * an earlier visit). It only chooses round numbers, so it need not be exact.
 */
export const GOLD_DOLLARS_PER_GRAM = 130;

/** The nearest of 1, 2, 5, 10, 20, 50, … to n, by ratio. */
export function roundNice(n: number): number {
  if (!Number.isFinite(n) || n <= 0) return 0;
  const power = 10 ** Math.floor(Math.log10(n));
  let best = power;
  for (const k of [2, 5, 10]) {
    const candidate = k * power;
    if (Math.abs(Math.log(candidate / n)) < Math.abs(Math.log(best / n))) best = candidate;
  }
  return best;
}

/**
 * What one US dollar is worth in the visitor's currency: the rate that came
 * with today's prices, or else one read from the price of gold. Null when
 * neither is known, and then no amounts are offered.
 */
export function perDollarFrom(rate: number | null | undefined, goldPerGram: number): number | null {
  if (rate && Number.isFinite(rate) && rate > 0) return rate;
  if (Number.isFinite(goldPerGram) && goldPerGram > 0) return goldPerGram / GOLD_DOLLARS_PER_GRAM;
  return null;
}

/** The amounts to offer for a question, smallest first, never the same twice. */
export function roughAmounts(step: RoughStep, perDollar: number | null): number[] {
  if (!perDollar || !Number.isFinite(perDollar) || perDollar <= 0) return [];
  const out: number[] = [];
  for (const dollars of ROUGH_DOLLARS[step]) {
    const n = roundNice(dollars * perDollar);
    if (n >= 1 && !out.includes(n)) out.push(n);
  }
  return out;
}
