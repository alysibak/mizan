// Registered retirement and savings accounts: RRSP, TFSA and RESP in Canada,
// 401(k), IRA and Roth IRA in the United States, workplace pensions and SIPPs
// in the United Kingdom. Each has its own line in the calculator, a choice of
// how to count it, and the views behind each choice. Pure, so every rule here
// is unit-tested. What the calculator says about each account is in each
// language's messages (`calc.accounts`); the English name here labels its
// line wherever no language is given, as the ledger's own name.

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

/** The countries whose accounts have their own lines, by currency. */
export type AccountCurrency = "CAD" | "USD" | "GBP";

export interface AccountKind {
  key: AccountKey;
  currency: AccountCurrency;
  /** Its name in English, as the English messages' `calc.accounts.kinds` give it (a test checks). */
  label: string;
  /** The ways it can be counted, the usual one first. */
  methods: AccountMethod[];
  /** What taking it out today usually costs, in percent, until the reader sets their own. */
  defaultCost?: number;
}

export const ACCOUNT_KINDS: AccountKind[] = [
  {
    key: "rrsp",
    currency: "CAD",
    label: "RRSP or RRIF (REER, FERR)",
    methods: ["accessible", "full", "locked"],
    defaultCost: 30,
  },
  {
    key: "tfsa",
    currency: "CAD",
    label: "TFSA (CELI)",
    methods: ["full", "fund"],
  },
  {
    key: "resp",
    currency: "CAD",
    label: "RESP (REEE)",
    methods: ["contributions", "full", "locked"],
  },
  {
    key: "k401",
    currency: "USD",
    label: "401(k) or 403(b)",
    methods: ["accessible", "full", "locked"],
    defaultCost: 32,
  },
  {
    key: "ira",
    currency: "USD",
    label: "Traditional IRA",
    methods: ["accessible", "full", "locked"],
    defaultCost: 32,
  },
  {
    key: "roth",
    currency: "USD",
    label: "Roth IRA",
    methods: ["contributions", "accessible", "full"],
    defaultCost: 10,
  },
  {
    key: "workplace",
    currency: "GBP",
    label: "Workplace pension",
    methods: ["locked", "fund", "full"],
  },
  {
    key: "sipp",
    currency: "GBP",
    label: "SIPP or personal pension",
    methods: ["locked", "fund", "full"],
  },
];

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
