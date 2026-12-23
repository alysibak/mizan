// The public zakat calculator: a draft of what someone owns and owes, kept in
// their own browser, turned into input for the same engine the ledger uses.
// Pure, so every rule here is unit-tested.

import { calculateZakat, type ZakatResult } from "./zakat";
import { TOLA_GRAMS, usesTola, valueByWeight, type Metal } from "./metals";
import { toCents } from "./money";
import type { CategoryKey } from "./categories";
import {
  ACCOUNT_KINDS,
  accountZakatable,
  accountsFor,
  methodOf,
  type AccountDraft,
  type AccountKey,
  type AccountMethod,
} from "./accounts";

export type CalcFieldKey =
  | "cash"
  | "bank"
  | "gold"
  | "silver"
  | "jewellery"
  | "trading"
  | "crypto"
  | "longterm"
  | "business"
  | "receivables"
  | "pension"
  | "other"
  /** A registered account (RRSP, 401(k), SIPP…): its own line, never a typed field. */
  | "account"
  /** Money kept in another currency, converted at the reader's rate. */
  | "foreign";

export type WeighableKey = "gold" | "silver" | "jewellery";
export type PortionKey = "longterm" | "pension";

export interface CalcField {
  key: CalcFieldKey;
  category: CategoryKey;
  label: string;
  hint: string;
  /** Can be entered in grams, priced from the metal price. */
  metal?: Metal;
  /** The share of the value that is zakatable is the user's to set. */
  portion?: PortionKey;
}

export const CALC_FIELDS: CalcField[] = [
  {
    key: "cash",
    category: "cash",
    label: "Cash in hand",
    hint: "Notes and coins at home or in your wallet.",
  },
  {
    key: "bank",
    category: "bank",
    label: "Money in the bank",
    hint: "Current, savings and deposit accounts. Leave out interest earned: give it away separately.",
  },
  {
    key: "gold",
    category: "gold",
    label: "Gold you keep as savings",
    hint: "Coins, bars, and gold bought as an investment.",
    metal: "gold",
  },
  {
    key: "silver",
    category: "silver",
    label: "Silver you keep as savings",
    hint: "Coins, bars, and silver bought as an investment.",
    metal: "silver",
  },
  {
    key: "jewellery",
    category: "jewellery",
    label: "Gold jewellery you wear",
    hint: "Counted or not according to the choice below.",
    metal: "gold",
  },
  {
    key: "trading",
    category: "stocks_trading",
    label: "Shares and funds you trade",
    hint: "Bought to sell on: counted at today’s market value.",
  },
  {
    key: "crypto",
    category: "crypto",
    label: "Cryptocurrency",
    hint: "At today’s market value.",
  },
  {
    key: "longterm",
    category: "stocks_longterm",
    label: "Long-term shares and funds",
    hint: "Held for growth and dividends. Only part of the value is counted; set the share you follow.",
    portion: "longterm",
  },
  {
    key: "business",
    category: "business_inventory",
    label: "Business stock for sale",
    hint: "At what it would sell for today, not what it cost.",
  },
  {
    key: "receivables",
    category: "receivables",
    label: "Money owed to you",
    hint: "Loans you expect to be repaid. Leave out debts you doubt you will see.",
  },
  {
    key: "pension",
    category: "pension",
    label: "Pension you can withdraw",
    hint: "Treatment differs widely. Set the share you follow, or leave it out if you cannot access it.",
    portion: "pension",
  },
  {
    key: "other",
    category: "other",
    label: "Anything else zakatable",
    hint: "Rental income saved, a deposit you will get back, and the like.",
  },
];

export const DEFAULT_PORTION_PERCENT: Record<PortionKey, string> = {
  longterm: "25",
  pension: "25",
};

export type DecimalMark = "." | ",";

export interface CalcDraft {
  v: 1;
  currency: string;
  /**
   * The decimal mark of the locale the figures were typed in, so "1.500" is
   * fifteen hundred in Germany and one and a half in Canada. Null: unknown.
   */
  decimal: DecimalMark | null;
  /** Price per gram, as typed. */
  goldPrice: string;
  silverPrice: string;
  /** When the prices were filled from the live suggestion, if they were. */
  pricesAsOf: string | null;
  standard: "silver" | "gold";
  basis: "lunar" | "solar";
  /** Count jewellery worn for adornment (the Hanafi position). */
  jewelleryCounted: boolean;
  amounts: Partial<Record<CalcFieldKey, string>>;
  byWeight: Partial<Record<WeighableKey, boolean>>;
  grams: Partial<Record<WeighableKey, string>>;
  /** Fineness 0..1 as typed, e.g. "0.916" for 22 karat. */
  purity: Partial<Record<WeighableKey, string>>;
  portions: Partial<Record<PortionKey, string>>;
  debts: string;
  /** What has been given so far toward this zakat, for those who give in parts. */
  given: string;
  /** About `given`: when it was noted, and what was due then. */
  noted?: GivenNote;
  /**
   * The unit weights were typed in. Null: not chosen yet, so it follows the
   * currency (tola where gold is weighed in tola, else grams).
   */
  weightUnit: WeightUnit | null;
  /** Registered accounts, where the currency has them (CAD, USD, GBP). */
  accounts?: Partial<Record<AccountKey, AccountDraft>>;
  /**
   * Savings kept in another currency (money back home, a second account),
   * each with the rate to this draft's currency, as typed.
   */
  foreign?: ForeignHolding[];
}

/**
 * What was so when `given` was noted. It tells one year's giving from the
 * next, and a price that has moved from a figure that was changed.
 */
export interface GivenNote {
  /** YYYY-MM-DD the first of it was noted, and the last. */
  since: string;
  last: string;
  /** What was due when it was last noted. */
  due: number;
  /** The figures that was due on (see figuresMark); null where not known. */
  figures: number | null;
}

export interface ForeignHolding {
  currency: string;
  amount: string;
  /** Units of the draft's currency for one unit of `currency`. */
  rate: string;
}

/** At most this many foreign holdings are kept in a draft. */
export const MAX_FOREIGN = 6;

export type WeightUnit = "g" | "tola";

/** The unit weights are read in: the one chosen, else the currency's custom. */
export function weightUnitOf(draft: Pick<CalcDraft, "weightUnit" | "currency">): WeightUnit {
  return draft.weightUnit ?? (usesTola(draft.currency) ? "tola" : "g");
}

export const CALC_STORAGE_KEY = "mizan-calculator-v1";
/** Session note for the guide: it opened with the home page's number. */
export const FROM_HOME_KEY = "mizan-from-home";
/** The currency a visitor last picked anywhere on the public pages. */
export const VISITOR_CURRENCY_KEY = "mizan-visitor-currency";

export function emptyDraft(currency = "USD", decimal: DecimalMark | null = null): CalcDraft {
  return {
    v: 1,
    currency,
    decimal,
    goldPrice: "",
    silverPrice: "",
    pricesAsOf: null,
    standard: "silver",
    basis: "lunar",
    jewelleryCounted: false,
    amounts: {},
    byWeight: {},
    grams: {},
    purity: {},
    portions: {},
    debts: "",
    given: "",
    weightUnit: null,
    accounts: {},
  };
}

const MAX = 1e12;
/** Heaviest weight the ledger accepts, in grams. */
const MAX_GRAMS = 1e7;

/** The decimal mark a locale writes, e.g. "," for de-DE and fr-FR. */
export function decimalMarkFor(locale: string | null | undefined): DecimalMark {
  try {
    const part = new Intl.NumberFormat(locale ?? undefined)
      .formatToParts(1.5)
      .find((p) => p.type === "decimal");
    return part?.value === "," ? "," : ".";
  } catch {
    return ".";
  }
}

/**
 * The decimal mark this reader types: a comma where the page's language or
 * the browser's writes one. An Indonesian page is typed in the Indonesian
 * way on a phone set to English, and so is an English page on a German one.
 */
export function readerMark(intl: string): DecimalMark {
  const browser = typeof navigator === "undefined" ? null : navigator.language;
  return decimalMarkFor(intl) === "," ? "," : decimalMarkFor(browser);
}

/** The decimal mark kept beside figures in the browser, or null where none was kept. */
export function keptMark(raw: unknown): DecimalMark | null {
  return raw === "," || raw === "." ? raw : null;
}

/** The zeros of the digits people type: Arabic, Persian and Urdu, Bengali, Hindi. */
const ZEROS = [0x0660, 0x06f0, 0x09e6, 0x0966];

/**
 * Western digits for Arabic (٠–٩), Persian and Urdu (۰–۹), Bengali (০–৯) and
 * Hindi (०–९) ones, and the Arabic decimal and thousands marks for "." and ",".
 */
export function westernDigits(raw: string): string {
  return raw
    .replace(/[٠-٩۰-۹০-৯०-९]/g, (d) => {
      const code = d.charCodeAt(0);
      return String(code - ZEROS.find((zero) => code >= zero && code < zero + 10)!);
    })
    .replace(/\u066b/g, ".")
    .replace(/\u066c/g, ",");
}

/** A figure without the currency or words beside it: "Rs. 5,000" is "5,000", and "1.50 kr." is "1.50". */
export function bareFigure(raw: string): string {
  return (
    westernDigits(raw)
      // The dot after "Rs" or "kr" ends the word; it is no part of the number.
      .replace(/(\p{L})[.,]/gu, "$1")
      .replace(/[^\d.,-]/g, "")
  );
}

/**
 * A typed figure as a number, or null when there is none in it. Forgiving:
 * "12,500", "12 500", "$12,500.50", "Rs. 5,000", "0,88", and "1.234,56" all
 * read as people mean them. A lone separator followed by exactly three digits
 * ("1,500", "1.500") is the one ambiguous case; `decimal`, the writer's
 * locale mark, settles it. Without it a comma groups thousands and a dot is a
 * decimal point.
 */
function readFigure(raw: string, decimal: DecimalMark | null): number | null {
  const bare = bareFigure(raw);
  let s = bare.replace(/-/g, "");
  if (!/\d/.test(s)) return null;
  const lastComma = s.lastIndexOf(",");
  const lastDot = s.lastIndexOf(".");
  if (lastComma >= 0 && lastDot >= 0) {
    // Both marks: the later one is the decimal point.
    s = lastComma > lastDot ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  } else if (lastComma >= 0 || lastDot >= 0) {
    const mark = lastComma >= 0 ? "," : ".";
    const pieces = s.split(mark);
    const whole = pieces[0];
    const after = pieces[pieces.length - 1].length;
    let isDecimal: boolean;
    if (pieces.length > 2) isDecimal = false; // "1,234,567" or "1.234.567"
    else if (whole === "" || /^0+$/.test(whole) || after !== 3) isDecimal = true;
    else isDecimal = decimal ? decimal === mark : mark === ".";
    s = isDecimal ? s.replace(mark, ".") : s.split(mark).join("");
  }
  const n = Number(s);
  if (!Number.isFinite(n)) return null;
  return bare.startsWith("-") ? 0 - n : n;
}

/** A typed amount as a number, read as `readFigure` does. Blank, negative, or nonsense reads as 0. */
export function parseAmount(
  raw: string | null | undefined,
  decimal: DecimalMark | null = null,
): number {
  const n = raw ? readFigure(raw, decimal) : null;
  return n && n > 0 ? Math.min(n, MAX) : 0;
}

/**
 * A figure typed in an account's form, as the plain number to send: "500.000"
 * typed the Indonesian way is "500000". Blank when there is no number in it.
 * One below zero or far too large stays as it is, for the server to refuse.
 */
export function plainNumber(raw: string, decimal: DecimalMark): string {
  const n = readFigure(raw, decimal);
  return n === null ? "" : typedNumber(n, ".");
}

/**
 * A figure typed with one decimal mark, written again for another, so that
 * a page in another language reads it as it was meant: "1,500" typed in
 * English is "1500" for French, where "1,500" would be one and a half, and
 * "400,50" typed in French is "400.5" for English. Blank and unreadable
 * figures are left as they are.
 */
export function withDecimalMark(raw: string, from: DecimalMark, to: DecimalMark): string {
  if (from === to || !raw.trim()) return raw;
  const n = parseAmount(raw, from);
  return n > 0 ? typedNumber(n, to) : raw;
}

/**
 * A number Mizan fills in itself, such as a looked-up price, written with
 * the decimal mark the draft is read with. A silver price of 1.543 left as
 * "1.543" in a draft typed with decimal commas would be read back as 1,543:
 * a nisab a thousand times too high, and no zakat due for anyone.
 */
export function typedNumber(n: number, decimal: DecimalMark | null): string {
  // Written out in full: a tiny rate as a string would be "7.1e-7", read back as 7.17.
  const s = n.toLocaleString("en-US", { useGrouping: false, maximumFractionDigits: 20 });
  return decimal === "," ? s.replace(".", ",") : s;
}

/** A portion typed as a percentage, as a fraction 0..1. */
export function parsePercent(raw: string | null | undefined, fallback: number): number {
  if (raw === undefined || raw === null || raw.trim() === "") return fallback;
  const n = Number(westernDigits(raw).replace(",", ".").replace(/[%٪]/g, "").trim());
  if (!Number.isFinite(n)) return fallback;
  return Math.min(1, Math.max(0, n / 100));
}

/** Fineness as typed: "0.916", "91.6", "916", or "22k" all mean 22 karat. */
export function parsePurity(raw: string | null | undefined): number {
  if (!raw || raw.trim() === "") return 1;
  const t = westernDigits(raw).trim().toLowerCase();
  const karat = /^(\d{1,2}(?:\.\d+)?)\s*(k|kt|ct|karat|carat)$/.exec(t);
  if (karat) return Math.min(1, Number(karat[1]) / 24);
  const n = Number(t.replace(",", "."));
  if (!Number.isFinite(n) || n <= 0) return 1;
  if (n <= 1) return n;
  if (n <= 100) return n / 100;
  if (n <= 1000) return n / 1000;
  return 1;
}

export interface CalcLine {
  key: CalcFieldKey;
  /** For a registered account's line: which account. */
  account?: AccountKey;
  /** For money in another currency: which currency. */
  currency?: string;
  category: CategoryKey;
  label: string;
  amount: number;
  zakatablePortion: number;
  grams: number | null;
  purity: number | null;
  metal: Metal | null;
}

export interface CalcPrices {
  goldPricePerGram: number;
  silverPricePerGram: number;
}

export function draftPrices(draft: CalcDraft): CalcPrices {
  return {
    goldPricePerGram: parseAmount(draft.goldPrice, draft.decimal),
    silverPricePerGram: parseAmount(draft.silverPrice, draft.decimal),
  };
}

/** The draft at looked-up prices per gram, written so that it reads them back as they are. */
export function withPrices(
  draft: CalcDraft,
  prices: { gold: number; silver: number; asOf: string | null },
): CalcDraft {
  return {
    ...draft,
    goldPrice: typedNumber(prices.gold, draft.decimal),
    silverPrice: typedNumber(prices.silver, draft.decimal),
    pricesAsOf: prices.asOf,
  };
}

/**
 * The draft with every figure written again for a reader who types another
 * decimal mark, so that what they type next is read beside it as they mean
 * it. (Shares and fineness read the same with either mark.)
 */
export function draftInMark(draft: CalcDraft, to: DecimalMark): CalcDraft {
  const from = draft.decimal ?? ".";
  if (from === to) return draft.decimal ? draft : { ...draft, decimal: to };
  const again = (s: string) => withDecimalMark(s, from, to);
  const each = <K extends string>(figures: Partial<Record<K, string>>) =>
    Object.fromEntries(
      Object.entries<string | undefined>(figures).map(([k, v]) => [k, again(v ?? "")]),
    ) as Partial<Record<K, string>>;
  const accounts = Object.entries(draft.accounts ?? {}).map(([key, a]) => [
    key,
    { ...a, balance: again(a.balance ?? ""), contributions: again(a.contributions ?? "") },
  ]);
  return {
    ...draft,
    decimal: to,
    goldPrice: again(draft.goldPrice),
    silverPrice: again(draft.silverPrice),
    amounts: each(draft.amounts),
    grams: each(draft.grams),
    debts: again(draft.debts),
    given: again(draft.given),
    ...(draft.accounts ? { accounts: Object.fromEntries(accounts) as CalcDraft["accounts"] } : {}),
    ...(draft.foreign
      ? { foreign: draft.foreign.map((f) => ({ ...f, amount: again(f.amount), rate: again(f.rate) })) }
      : {}),
  };
}

/**
 * The draft in another currency. Its prices were per gram in the old one and
 * its rates led to it, so both go, to be looked up again.
 */
export function inCurrency(draft: CalcDraft, currency: string): CalcDraft {
  if (draft.currency === currency) return draft;
  return {
    ...draft,
    currency,
    goldPrice: "",
    silverPrice: "",
    pricesAsOf: null,
    ...(draft.foreign ? { foreign: draft.foreign.map((f) => ({ ...f, rate: "" })) } : {}),
  };
}

/** Units of the draft's currency for one of this row's; 1 when they are the same, 0 while unknown. */
function foreignRate(f: ForeignHolding, draft: Pick<CalcDraft, "currency" | "decimal">): number {
  return f.currency === draft.currency ? 1 : parseAmount(f.rate, draft.decimal);
}

/**
 * Whether a kept rate may have been filled in by an earlier version, which
 * wrote "655.957" (francs to the euro) for a draft that reads it as 655,957.
 */
function maybeThousandfold(f: ForeignHolding, decimal: DecimalMark | null): boolean {
  return decimal === "," && /^\d{1,3}\.\d{3}$/.test(f.rate.trim());
}

/** The other currencies in the draft whose rate is to be looked up. */
export function ratesNeeded(draft: CalcDraft): string[] {
  const needed = (draft.foreign ?? []).filter(
    (f) => f.currency !== draft.currency && (!(foreignRate(f, draft) > 0) || maybeThousandfold(f, draft.decimal)),
  );
  return [...new Set(needed.map((f) => f.currency))];
}

/**
 * The draft with today's rates into `to` where a row has none. A rate the
 * person typed stays, unless it is one that ratesNeeded doubts and reads a
 * hundred times today's or more. Nothing changes if the draft has moved to
 * another currency since they were asked for.
 */
export function withRates(draft: CalcDraft, to: string, rates: Record<string, number>): CalcDraft {
  if (draft.currency !== to || !draft.foreign) return draft;
  return {
    ...draft,
    foreign: draft.foreign.map((f) => {
      const today = rates[f.currency];
      if (!(today > 0) || f.currency === to) return f;
      const kept = foreignRate(f, draft);
      if (kept > 0 && !(maybeThousandfold(f, draft.decimal) && kept > 100 * today)) return f;
      return { ...f, rate: typedNumber(Number(today.toPrecision(6)), draft.decimal) };
    }),
  };
}

/** Each non-empty holding in the draft, valued and with its zakatable share. */
export function draftLines(draft: CalcDraft): CalcLine[] {
  const prices = draftPrices(draft);
  const lines: CalcLine[] = [];
  for (const field of CALC_FIELDS) {
    const weighable = field.metal ? (field.key as WeighableKey) : null;
    let amount: number;
    let grams: number | null = null;
    let purity: number | null = null;
    if (weighable && draft.byWeight[weighable]) {
      const perUnit = weightUnitOf(draft) === "tola" ? TOLA_GRAMS : 1;
      grams = Math.min(parseAmount(draft.grams[weighable], draft.decimal) * perUnit, MAX_GRAMS);
      purity = parsePurity(draft.purity[weighable]);
      const perGram =
        field.metal === "silver" ? prices.silverPricePerGram : prices.goldPricePerGram;
      amount = valueByWeight(grams, purity, perGram);
      if (!(grams > 0)) continue;
    } else {
      amount = toCents(parseAmount(draft.amounts[field.key], draft.decimal));
      if (!(amount > 0)) continue;
    }

    let portion = 1;
    if (field.portion) {
      portion = parsePercent(
        draft.portions[field.portion],
        Number(DEFAULT_PORTION_PERCENT[field.portion]) / 100,
      );
    } else if (field.key === "jewellery") {
      portion = draft.jewelleryCounted ? 1 : 0;
    }

    lines.push({
      key: field.key,
      category: field.category,
      label: field.label,
      amount,
      zakatablePortion: portion,
      grams,
      purity,
      metal: grams ? (field.metal ?? null) : null,
    });
  }

  // Registered accounts in this currency, each counted the way chosen. The
  // fund method counts the fund's shares at the long-term shares' share.
  const sharesPortion = parsePercent(
    draft.portions.longterm,
    Number(DEFAULT_PORTION_PERCENT.longterm) / 100,
  );
  for (const kind of accountsFor(draft.currency)) {
    const typed = draft.accounts?.[kind.key];
    const balance = toCents(parseAmount(typed?.balance, draft.decimal));
    if (!(balance > 0)) continue;
    const zakatable = accountZakatable(
      kind,
      {
        balance,
        method: methodOf(kind, typed),
        cost: typed?.cost?.trim() ? parsePercent(typed.cost, 0) : null,
        cash: parsePercent(typed?.cash, 0),
        contributions: parseAmount(typed?.contributions, draft.decimal),
      },
      sharesPortion,
    );
    lines.push({
      key: "account",
      account: kind.key,
      category: "pension",
      label: kind.label,
      amount: balance,
      zakatablePortion: zakatable / balance,
      grams: null,
      purity: null,
      metal: null,
    });
  }
  // Money in other currencies counts like cash, at the reader's rate.
  for (const f of draft.foreign ?? []) {
    const amount = parseAmount(f.amount, draft.decimal);
    const rate = foreignRate(f, draft);
    if (!(amount > 0) || !(rate > 0)) continue;
    lines.push({
      key: "foreign",
      currency: f.currency,
      category: "cash",
      label: `Money in ${f.currency}`,
      amount: toCents(amount * rate),
      zakatablePortion: 1,
      grams: null,
      purity: null,
      metal: null,
    });
  }
  return lines;
}

export interface CalcOutcome {
  lines: CalcLine[];
  debts: number;
  result: ZakatResult;
  /** The chosen standard's metal price is missing, so nisab is unknown. */
  needsPrices: boolean;
  /** Something is weighed in grams but its metal price is missing. */
  needsWeightPrice: boolean;
  /** Money in another currency is not counted, for want of its rate. */
  needsRates: boolean;
}

export function computeDraft(draft: CalcDraft): CalcOutcome {
  const lines = draftLines(draft);
  const prices = draftPrices(draft);
  const debts = toCents(parseAmount(draft.debts, draft.decimal));
  const result = calculateZakat({
    assets: lines,
    liabilities: debts > 0 ? [{ label: "Debts due now", amount: debts, deductible: true }] : [],
    prices,
    standard: draft.standard,
    basis: draft.basis,
    currency: draft.currency,
  });
  const needsPrices =
    draft.standard === "gold" ? !(prices.goldPricePerGram > 0) : !(prices.silverPricePerGram > 0);
  const needsWeightPrice = CALC_FIELDS.some((f) => {
    const k = f.key as WeighableKey;
    if (!f.metal || !draft.byWeight[k] || !(parseAmount(draft.grams[k], draft.decimal) > 0)) {
      return false;
    }
    return f.metal === "silver" ? !(prices.silverPricePerGram > 0) : !(prices.goldPricePerGram > 0);
  });
  const needsRates = (draft.foreign ?? []).some(
    (f) => parseAmount(f.amount, draft.decimal) > 0 && !(foreignRate(f, draft) > 0),
  );
  return { lines, debts, result, needsPrices, needsWeightPrice, needsRates };
}

/**
 * What was typed, as one number: the zakat on it at set prices and rates. It
 * changes when a figure does, and stays when gold, silver or a currency moves.
 */
export function figuresMark(draft: CalcDraft): number {
  const { result } = computeDraft({
    ...withPrices(draft, { gold: 100, silver: 1, asOf: null }),
    foreign: draft.foreign?.map((f) => ({ ...f, rate: "1" })),
  });
  return toCents(result.netZakatable * result.rate);
}

/** True when nothing has been entered yet. */
export function draftIsEmpty(draft: CalcDraft): boolean {
  return draftLines(draft).length === 0 && !(parseAmount(draft.debts, draft.decimal) > 0);
}

function str(v: unknown, max = 40): string {
  return typeof v === "string" ? v.slice(0, max) : "";
}

function strMap<K extends string>(v: unknown, keys: readonly K[]): Partial<Record<K, string>> {
  const out: Partial<Record<K, string>> = {};
  if (!v || typeof v !== "object") return out;
  for (const k of keys) {
    const s = str((v as Record<string, unknown>)[k]);
    if (s) out[k] = s;
  }
  return out;
}

const FIELD_KEYS = CALC_FIELDS.map((f) => f.key);
const WEIGHABLE_KEYS: readonly WeighableKey[] = ["gold", "silver", "jewellery"];
const PORTION_KEYS: readonly PortionKey[] = ["longterm", "pension"];

/** A stored draft, checked field by field. Anything unreadable falls back. */
const ACCOUNT_METHODS: readonly AccountMethod[] = ["accessible", "full", "locked", "fund", "contributions"];

/** Registered accounts as stored: known accounts and methods only, every figure a short string. */
function parseForeign(raw: unknown): ForeignHolding[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, MAX_FOREIGN)
    .filter((f): f is Record<string, unknown> => Boolean(f) && typeof f === "object")
    .map((f) => ({ currency: /^[A-Z]{3}$/.test(String(f.currency)) ? String(f.currency) : "USD", amount: str(f.amount), rate: str(f.rate) }));
}

/** When the giving was noted, if all of it can be read. */
function parseNoted(raw: unknown): { noted?: GivenNote } {
  const n = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const day = (v: unknown) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
  const amount = (v: unknown) => typeof v === "number" && v >= 0 && v <= MAX;
  if (!day(n.since) || !day(n.last) || !amount(n.due)) return {};
  return {
    noted: {
      since: n.since as string,
      last: n.last as string,
      due: n.due as number,
      figures: amount(n.figures) ? (n.figures as number) : null,
    },
  };
}

function parseAccounts(raw: unknown): Partial<Record<AccountKey, AccountDraft>> {
  const out: Partial<Record<AccountKey, AccountDraft>> = {};
  if (!raw || typeof raw !== "object") return out;
  for (const { key } of ACCOUNT_KINDS) {
    const a = (raw as Record<string, unknown>)[key];
    if (!a || typeof a !== "object") continue;
    const r = a as Record<string, unknown>;
    out[key] = {
      balance: str(r.balance),
      method: ACCOUNT_METHODS.includes(r.method as AccountMethod) ? (r.method as AccountMethod) : null,
      cost: str(r.cost),
      cash: str(r.cash),
      contributions: str(r.contributions),
    };
  }
  return out;
}

export function parseDraft(raw: string | null | undefined): CalcDraft | null {
  if (!raw) return null;
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!data || typeof data !== "object" || data.v !== 1) return null;
  const currency = str(data.currency, 3).toUpperCase();
  const byWeight: Partial<Record<WeighableKey, boolean>> = {};
  const rawWeight = (data.byWeight ?? {}) as Record<string, unknown>;
  for (const k of WEIGHABLE_KEYS) if (rawWeight[k] === true) byWeight[k] = true;
  const decimal = keptMark(data.decimal);
  const pricesAsOf = str(data.pricesAsOf, 40) || null;
  // Looked-up prices used to be kept with a point whatever the draft's own
  // mark; a typed price has no date, and is left as it was typed.
  const price = (raw: unknown) =>
    pricesAsOf && decimal === "," ? str(raw).replace(".", ",") : str(raw);
  return {
    v: 1,
    currency: /^[A-Z]{3}$/.test(currency) ? currency : "USD",
    decimal,
    goldPrice: price(data.goldPrice),
    silverPrice: price(data.silverPrice),
    pricesAsOf,
    standard: data.standard === "gold" ? "gold" : "silver",
    basis: data.basis === "solar" ? "solar" : "lunar",
    jewelleryCounted: data.jewelleryCounted === true,
    amounts: strMap(data.amounts, FIELD_KEYS),
    byWeight,
    grams: strMap(data.grams, WEIGHABLE_KEYS),
    purity: strMap(data.purity, WEIGHABLE_KEYS),
    portions: strMap(data.portions, PORTION_KEYS),
    debts: str(data.debts),
    given: str(data.given),
    ...parseNoted(data.noted),
    // Drafts from before the choice existed were typed in grams.
    weightUnit:
      data.weightUnit === "g" || data.weightUnit === "tola"
        ? data.weightUnit
        : "weightUnit" in data
          ? null
          : "g",
    accounts: parseAccounts(data.accounts),
    ...(Array.isArray(data.foreign) && data.foreign.length ? { foreign: parseForeign(data.foreign) } : {}),
  };
}

export interface LedgerCarryOver {
  currency: string;
  prices: CalcPrices;
  assets: {
    category: CategoryKey;
    label: string;
    amount: number;
    zakatablePortion: number;
    grams?: number;
    purity?: number;
    metal?: Metal;
  }[];
  liabilities: { label: string; amount: number; deductible: true }[];
}

/** What the lines are called in the account's language; English where left out. */
export interface LedgerLabels {
  fields?: Partial<Record<CalcFieldKey, string>>;
  /** Registered accounts, each keeping its own name (RRSP, 401(k)…) inside the words. */
  accounts?: Partial<Record<AccountKey, string>>;
  debts?: string;
}

/** The draft as ledger rows, for bringing it into a new account. */
export function draftToLedger(draft: CalcDraft, labels: LedgerLabels = {}): LedgerCarryOver {
  return {
    currency: draft.currency,
    prices: draftPrices(draft),
    assets: draftLines(draft).map((l) => ({
      category: l.category,
      label: (l.account ? labels.accounts?.[l.account] : labels.fields?.[l.key]) || l.label,
      amount: l.amount,
      zakatablePortion: l.zakatablePortion,
      ...(l.grams && l.metal
        ? { grams: l.grams, purity: l.purity ?? 1, metal: l.metal }
        : {}),
    })),
    liabilities:
      parseAmount(draft.debts, draft.decimal) > 0
        ? [
            {
              label: labels.debts || "Debts due now",
              amount: toCents(parseAmount(draft.debts, draft.decimal)),
              deductible: true,
            },
          ]
        : [],
  };
}

/** A sensible starting currency from the browser's region, e.g. en-PK → PKR. */
const REGION_CURRENCY: Record<string, string> = {
  US: "USD", CA: "CAD", GB: "GBP", IE: "EUR", AU: "AUD", NZ: "NZD", ZA: "ZAR",
  DE: "EUR", FR: "EUR", NL: "EUR", BE: "EUR", ES: "EUR", IT: "EUR", AT: "EUR",
  FI: "EUR", PT: "EUR", GR: "EUR", SE: "SEK", NO: "NOK", DK: "DKK", CH: "CHF",
  SA: "SAR", AE: "AED", QA: "QAR", KW: "KWD", BH: "BHD", OM: "OMR", JO: "JOD",
  EG: "EGP", MA: "MAD", DZ: "DZD", TN: "TND", LY: "LYD", IQ: "IQD", LB: "LBP",
  SD: "SDG", TR: "TRY", PK: "PKR", IN: "INR", BD: "BDT", LK: "LKR", MV: "MVR",
  AF: "AFN", ID: "IDR", MY: "MYR", SG: "SGD", BN: "BND", PH: "PHP", TH: "THB",
  NG: "NGN", GH: "GHS", KE: "KES", TZ: "TZS", UG: "UGX", ET: "ETB", SO: "SOS",
  SN: "XOF", ML: "XOF", CI: "XOF", NE: "XOF", BF: "XOF", UZ: "UZS", KZ: "KZT",
  AZ: "AZN", BA: "BAM", AL: "ALL", XK: "EUR", RU: "RUB", BR: "BRL", MX: "MXN",
  JP: "JPY", KR: "KRW", CN: "CNY", HK: "HKD",
};

export function currencyForLocale(locale: string | null | undefined): string {
  if (!locale) return "USD";
  try {
    const region = new Intl.Locale(locale).maximize().region;
    return (region && REGION_CURRENCY[region]) || "USD";
  } catch {
    return "USD";
  }
}

/** Currencies offered in the calculator's picker, most-used first. */
export const CALC_CURRENCIES = [
  "USD", "GBP", "EUR", "CAD", "AUD", "SAR", "AED", "QAR", "KWD", "BHD", "OMR",
  "JOD", "EGP", "MAD", "DZD", "TND", "TRY", "PKR", "INR", "BDT", "LKR", "IDR",
  "MYR", "SGD", "BND", "NGN", "GHS", "KES", "TZS", "UGX", "ZAR", "XOF", "ETB",
  "SOS", "SDG", "IQD", "LYD", "AFN", "UZS", "KZT", "AZN", "BAM", "ALL", "MVR",
  "NZD", "CHF", "SEK", "NOK", "DKK", "PHP", "THB", "RUB", "BRL", "MXN", "JPY",
  "KRW", "CNY", "HKD", "LBP",
] as const;
