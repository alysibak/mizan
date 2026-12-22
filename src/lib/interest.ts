import { keptMark, parseAmount, type DecimalMark } from "./calculator";

/**
 * Bank interest set aside to be given away. It is not zakat and is not
 * counted in it; My zakat reminds the visitor until it has been given.
 */
export const INTEREST_KEY = "mizan-interest-v1";

export interface InterestState {
  balance: string;
  interest: string;
  /** The decimal mark the figures were typed with; null for those from before it was kept, always ".". */
  decimal: DecimalMark | null;
  /** Ticked once it has been given away. */
  given: boolean;
}

export const EMPTY_INTEREST: InterestState = { balance: "", interest: "", decimal: null, given: false };

export function parseInterest(raw: string | null): InterestState {
  if (!raw) return EMPTY_INTEREST;
  try {
    const v = JSON.parse(raw) as Partial<Record<keyof InterestState, unknown>>;
    const text = (x: unknown) => (typeof x === "string" ? x.slice(0, 40) : "");
    return {
      balance: text(v.balance),
      interest: text(v.interest),
      decimal: keptMark(v.decimal),
      given: v.given === true,
    };
  } catch {
    return EMPTY_INTEREST;
  }
}

/** The balance and the interest in it, as numbers; the interest is never more than the balance. */
export function interestFigures(s: InterestState): { balance: number; interest: number } {
  const mark = s.decimal ?? ".";
  const balance = parseAmount(s.balance, mark);
  return { balance, interest: Math.min(parseAmount(s.interest, mark), balance || Infinity) };
}
