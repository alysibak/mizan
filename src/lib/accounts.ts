// Registered retirement and savings accounts: RRSP, TFSA and RESP in Canada,
// 401(k), IRA and Roth IRA in the United States, workplace pensions and SIPPs
// in the United Kingdom. Each has its own line in the calculator, a choice of
// how to count it, and the views behind each choice. Pure, so every rule here
// is unit-tested. The words are in English for now, like the evidence.

import { toCents } from "./money";

export type AccountKey = "rrsp" | "tfsa" | "resp" | "k401" | "ira" | "roth" | "workplace" | "sipp";

/**
 * How an account is counted:
 * - accessible: what you would have if you took it out today, after the tax
 *   and any penalty for taking it out early.
 * - full: the whole balance, like money in the bank.
 * - locked: nothing until you can draw it.
 * - fund: from how the fund is invested: its cash in full, its shares at the
 *   share you count for long-term shares.
 * - contributions: what you put in, which you can take back (an RESP); for a
 *   Roth IRA, the earnings on top are counted as you could take them out.
 */
export type AccountMethod = "accessible" | "full" | "locked" | "fund" | "contributions";

export interface AccountDraft {
  balance?: string;
  /** Null or missing: the account's usual method, the first it offers. */
  method?: AccountMethod | null;
  /** What taking it out today would cost, as a percentage (tax and penalty). */
  cost?: string;
  /** The share of the fund held in cash and bonds, as a percentage. */
  cash?: string;
  /** What you paid in yourself. */
  contributions?: string;
}

export interface AccountKind {
  key: AccountKey;
  currency: "CAD" | "USD" | "GBP";
  label: string;
  hint: string;
  /** The ways it can be counted, the usual one first. */
  methods: AccountMethod[];
  /** What taking it out today usually costs, in percent, until the reader sets their own. */
  defaultCost?: number;
  costHint?: string;
}

export const ACCOUNT_KINDS: AccountKind[] = [
  {
    key: "rrsp",
    currency: "CAD",
    label: "RRSP or RRIF (REER, FERR)",
    hint: "Retirement savings you can withdraw, with tax taken off.",
    methods: ["accessible", "full", "locked"],
    defaultCost: 30,
    costHint:
      "Withholding tax is 10% to 30%, more in Quebec, and your year-end tax may be more. Use your own rate if you know it.",
  },
  {
    key: "tfsa",
    currency: "CAD",
    label: "TFSA (CELI)",
    hint: "You can take it out tax-free at any time, so it counts like your other savings.",
    methods: ["full", "fund"],
  },
  {
    key: "resp",
    currency: "CAD",
    label: "RESP (REEE)",
    hint: "Your own contributions can come back to you. The government grants and the growth are for the child’s education.",
    methods: ["contributions", "full", "locked"],
  },
  {
    key: "k401",
    currency: "USD",
    label: "401(k) or 403(b)",
    hint: "A workplace plan. Taken out before 59½, most of it carries a 10% penalty as well as income tax.",
    methods: ["accessible", "full", "locked"],
    defaultCost: 32,
    costHint: "The 10% early-withdrawal penalty plus your income tax rate: 32% assumes 22% tax. After 59½, just your tax.",
  },
  {
    key: "ira",
    currency: "USD",
    label: "Traditional IRA",
    hint: "Taken out before 59½, it carries a 10% penalty as well as income tax.",
    methods: ["accessible", "full", "locked"],
    defaultCost: 32,
    costHint: "The 10% early-withdrawal penalty plus your income tax rate: 32% assumes 22% tax. After 59½, just your tax.",
  },
  {
    key: "roth",
    currency: "USD",
    label: "Roth IRA",
    hint: "What you put in can be taken out at any time without tax or penalty; the earnings cannot, before 59½.",
    methods: ["contributions", "accessible", "full"],
    defaultCost: 10,
    costHint: "What taking the earnings out early would cost: the 10% penalty, plus tax if it applies to you.",
  },
  {
    key: "workplace",
    currency: "GBP",
    label: "Workplace pension",
    hint: "A defined-contribution pension. Most cannot be drawn before 55 (57 from 2028).",
    methods: ["locked", "fund", "full"],
  },
  {
    key: "sipp",
    currency: "GBP",
    label: "SIPP or personal pension",
    hint: "Most cannot be drawn before 55 (57 from 2028).",
    methods: ["locked", "fund", "full"],
  },
];

export const METHOD_TEXT: Record<AccountMethod, string> = {
  accessible: "What you could take out today, after tax and penalty",
  full: "The whole balance",
  locked: "Nothing until you can draw it",
  fund: "The fund’s cash, and its shares as you count shares",
  contributions: "What you put in",
};

/** The views and their sources, once per country. */
export const ACCOUNT_VIEWS: Record<AccountKind["currency"], { views: string[]; sources: string[] }> = {
  CAD: {
    views: [
      "A common view counts an RRSP at what you would have after the withdrawal tax. Some count the whole balance; some count nothing until you withdraw it.",
      "A TFSA can be emptied tax-free at any time, so it counts like your savings.",
      "In an RESP, what you put in is yours to take back; the grants and growth are meant for the child.",
      "Only registered charities can give a tax receipt for zakat, and a gift directed to a named family generally cannot be receipted.",
    ],
    sources: ["lifemoney.ca on zakat on RRSPs and TFSAs", "Canada Revenue Agency on gifts and receipts"],
  },
  USD: {
    views: [
      "Views on 401(k)s and IRAs range from the whole balance to the accessible value: the balance less the 10% early-withdrawal penalty and income tax. Some count nothing until 59½.",
      "In a Roth IRA, what you put in can be taken out freely, so it is counted in full; the earnings are counted as you could take them out.",
    ],
    sources: [
      "AMJA, fatwa on zakat and the 401(k) retirement plan",
      "Zakat Foundation of America on 401(k) plans and IRAs",
      "HalalWallet on zakat on 401(k), IRA and Roth (2026)",
    ],
  },
  GBP: {
    views: [
      "Most pensions cannot be drawn before 55 (57 from 2028), and many scholars say no zakat is due on them until they can.",
      "The National Zakat Foundation counts the zakatable share of the fund from how it is invested: its cash in full, and its shares at their zakatable share.",
    ],
    sources: ["National Zakat Foundation, zakat calculator", "Islamic Finance Guru on zakat on pensions and SIPPs"],
  },
};

/** The accounts with their own lines in this currency, if any. */
export function accountsFor(currency: string): AccountKind[] {
  return ACCOUNT_KINDS.filter((a) => a.currency === currency.toUpperCase());
}

export function accountKind(key: AccountKey): AccountKind {
  return ACCOUNT_KINDS.find((a) => a.key === key)!;
}

/** The method in use: the one chosen, if the account offers it, else its usual one. */
export function methodOf(kind: AccountKind, draft: AccountDraft | undefined): AccountMethod {
  const chosen = draft?.method;
  return chosen && kind.methods.includes(chosen) ? chosen : kind.methods[0];
}

/** An account's figures, read from what was typed. Fractions are 0..1. */
export interface AccountFigures {
  balance: number;
  method: AccountMethod;
  /** What taking it out today costs; null: the account's usual figure. */
  cost: number | null;
  /** The share of the fund in cash and bonds. */
  cash: number;
  contributions: number;
}

/**
 * The part of an account's balance counted for zakat, to the cent.
 * `sharesPortion` is the share counted for long-term shares, which the fund
 * method applies to the fund's shares.
 */
export function accountZakatable(kind: AccountKind, f: AccountFigures, sharesPortion: number): number {
  const balance = toCents(f.balance);
  if (!(balance > 0)) return 0;
  const cost = Math.min(1, Math.max(0, f.cost ?? (kind.defaultCost ?? 0) / 100));
  const method = kind.methods.includes(f.method) ? f.method : kind.methods[0];
  let zakatable: number;
  switch (method) {
    case "accessible":
      zakatable = balance * (1 - cost);
      break;
    case "full":
      zakatable = balance;
      break;
    case "locked":
      zakatable = 0;
      break;
    case "fund": {
      const cash = Math.min(1, Math.max(0, f.cash));
      zakatable = balance * (cash + (1 - cash) * sharesPortion);
      break;
    }
    case "contributions": {
      const paidIn = Math.min(balance, toCents(Math.max(0, f.contributions)));
      // A Roth IRA's earnings can be taken out too, at a cost; an RESP's cannot.
      zakatable = kind.key === "roth" ? paidIn + (balance - paidIn) * (1 - cost) : paidIn;
      break;
    }
  }
  return toCents(Math.max(0, Math.min(balance, zakatable)));
}
