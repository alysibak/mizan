import { bareFigure, parseAmount, westernDigits, type DecimalMark } from "./calculator";
import { CATEGORIES, categoryMeta, type CategoryKey } from "./categories";

export interface ImportRow {
  category: CategoryKey;
  label: string;
  amount: number;
  zakatablePortion: number;
}

/** What could not be read, for the page to say in the account's language. */
export type ImportIssue =
  | { kind: "nothing" }
  | { kind: "oneColumn" }
  | { kind: "noName"; line: number }
  | { kind: "noAmount"; line: number; label: string }
  | { kind: "negative"; line: number; label: string };

export interface ParseResult {
  rows: ImportRow[];
  /** The same problems as `issues`, in English. */
  errors: string[];
  issues: ImportIssue[];
}

const KEYS = Object.keys(CATEGORIES) as CategoryKey[];

const HEADER_ALIASES: Record<string, "category" | "label" | "amount" | "portion"> = {
  category: "category",
  type: "category",
  class: "category",
  label: "label",
  description: "label",
  name: "label",
  account: "label",
  memo: "label",
  amount: "amount",
  value: "amount",
  balance: "amount",
  total: "amount",
  portion: "portion",
  zakatableportion: "portion",
  zakatable: "portion",
  "%": "portion",
};

function normalizeHeader(raw: string): string {
  return raw.trim().toLowerCase().replace(/[^a-z%]/g, "");
}

function splitCsvLine(line: string, separator: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === separator) {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

/**
 * What parts the cells of a line. A row copied from a spreadsheet has tabs; a
 * file saved where the comma is the decimal mark has ";", so its amounts can
 * be "1.234,56"; any other has commas.
 */
function separators(lines: string[]): (line: string) => string {
  const unquoted = (line: string) => line.replace(/"[^"]*"/g, "");
  const semicolons = lines.filter((l) => unquoted(l).includes(";")).length;
  return (line) => (unquoted(line).includes("\t") ? "\t" : semicolons * 2 > lines.length ? ";" : ",");
}

/** Figures that can only be meant with a dot for decimals: "1200.50", "1,234.5", "1,250,000". */
const DOT_DECIMALS = /^\d+\.(\d{1,2}|\d{4,})$|^[\d,]+,\d{3}\.\d+$|^\d{1,3}(,\d{2,3}){2,}$/;

/**
 * The decimal mark the figures themselves show, or null where none leaves no
 * doubt: a "1,234.56" anywhere in an export says that its "1,500" is fifteen
 * hundred, whoever reads it.
 */
function markShown(figures: string[]): DecimalMark | null {
  const shown = new Set<DecimalMark>();
  for (const figure of figures) {
    const s = bareFigure(figure).replace(/-/g, "");
    if (DOT_DECIMALS.test(s)) shown.add(".");
    else if (DOT_DECIMALS.test(s.replace(/[.,]/g, (mark) => (mark === "." ? "," : ".")))) shown.add(",");
  }
  return shown.size === 1 ? [...shown][0] : null;
}

/**
 * Read a money cell, with any currency beside it. A negative figure (-500,
 * (500), or 500-) is reported rather than flipped: on a statement it is
 * usually a debt, which belongs under liabilities, not in wealth.
 */
function readAmount(raw: string, mark: DecimalMark): number | "none" | "negative" {
  // "5,000/-" is how a sum is written out in South Asia: nothing after it, not below zero.
  const figure = westernDigits(raw).replace(/\/[-=]/g, "").replace(/\u2212/g, "-");
  if (!/\d/.test(figure)) return "none";
  const value = parseAmount(figure.replace(/[()-]/g, ""), mark);
  const below = /^-|-$|^\(.*\)$/.test(figure.replace(/[^\d()-]/g, ""));
  return below && value > 0 ? "negative" : value;
}

/** Read a portion cell: "0.3", "0,3", "30", or "30%" all mean 30%. */
function readPortion(raw: string, mark: DecimalMark): number | null {
  const figure = westernDigits(raw);
  if (!/\d/.test(figure) || figure.trim().startsWith("-")) return null;
  const p = parseAmount(figure, mark);
  return Math.min(1, figure.includes("%") || p > 1 ? p / 100 : p);
}

/**
 * Between commas, an unquoted "1,234.56" arrives as the cells "1" and
 * "234.56". Rejoin a 1–3 digit cell with following exact three-digit groups,
 * at most `extra` of them, so that the cells after it are back in their place.
 * A currency may stand before or after ("Rs. 5" and "000/-").
 */
function rejoinAmount(cells: string[], at: number, extra: number): string[] {
  const cell = (i: number) => westernDigits(cells[i] ?? "").trim();
  let end = at + 1;
  if (/^\D{0,5}\d{1,3}$/.test(cell(at))) {
    while (end <= at + extra && /^\d{3}(\.\d+)?\D{0,4}$/.test(cell(end))) end++;
  }
  return [...cells.slice(0, at), cells.slice(at, end).join(""), ...cells.slice(end)];
}

function isCategoryKey(raw: string | undefined): boolean {
  const key = (raw ?? "").trim().toLowerCase().replace(/[\s-]+/g, "_");
  return (KEYS as string[]).includes(key);
}

export function guessCategory(text: string): CategoryKey {
  const t = text.toLowerCase();
  if (/\b(jewel|jewellery|jewelry|ring|necklace|bracelet)\b/.test(t)) return "jewellery";
  if (/\b(gold|dinar|sovereign)\b/.test(t)) return "gold";
  if (/\b(silver|dirham)\b/.test(t)) return "silver";
  if (/\b(bitcoin|btc|eth|crypto|usdc|coinbase)\b/.test(t)) return "crypto";
  if (/\b(pension|rrsp|401k|rrif|retirement)\b/.test(t)) return "pension";
  if (/\b(inventory|stock in trade|goods for sale)\b/.test(t)) return "business_inventory";
  if (/\b(owed|receivable|invoice)\b/.test(t)) return "receivables";
  if (/\b(trading|day.?trade|margin)\b/.test(t)) return "stocks_trading";
  if (/\b(stock|etf|broker|brokerage|tfsa|rrsp|index|equity|share)\b/.test(t))
    return "stocks_longterm";
  if (/\b(cash on hand|wallet|petty)\b/.test(t)) return "cash";
  if (/\b(chequing|checking|savings|bank|account)\b/.test(t)) return "bank";
  return "other";
}

function asCategory(raw: string | undefined, label: string): CategoryKey {
  const key = (raw ?? "").trim().toLowerCase().replace(/[\s-]+/g, "_");
  if ((KEYS as string[]).includes(key)) return key as CategoryKey;
  return guessCategory(`${raw ?? ""} ${label}`);
}

/**
 * Parse a pasted bank/broker export. Header row optional.
 * Accepts category,label,amount[,portion] or label,amount.
 *
 * `defaultPortion` supplies the portion for rows without one (pass the
 * school-aware default so jewellery follows the user's madhhab profile).
 * `readerMark` is the decimal mark the person reading the page writes, for
 * figures such as "500.000" where the rows do not show theirs.
 */
export function parseAssetCsv(
  text: string,
  defaultPortion: (category: CategoryKey) => number = (c) =>
    categoryMeta(c).defaultZakatablePortion,
  readerMark: DecimalMark = ".",
): ParseResult {
  const errors: string[] = [];
  const issues: ImportIssue[] = [];
  const rows: ImportRow[] = [];
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith("#"));

  if (lines.length === 0) {
    return { rows, errors: ["Nothing to import."], issues: [{ kind: "nothing" }] };
  }

  const separator = separators(lines);
  const firstCells = splitCsvLine(lines[0], separator(lines[0]));
  const mapped = firstCells.map((c) => HEADER_ALIASES[normalizeHeader(c)]);
  const hasHeader = mapped.some(Boolean);
  const start = hasHeader ? 1 : 0;

  const categoryIdx = mapped.indexOf("category");
  let labelIdx = mapped.indexOf("label");
  let amountIdx = mapped.indexOf("amount");
  const portionIdx = mapped.indexOf("portion");

  if (!hasHeader && firstCells.length === 1) {
    return { rows, errors: ["Each line needs a label and an amount."], issues: [{ kind: "oneColumn" }] };
  }
  if (hasHeader) {
    if (labelIdx < 0) labelIdx = 0;
    if (amountIdx < 0) {
      amountIdx = firstCells.length > 1 ? 1 : 0;
    }
  }

  const read = lines.slice(start).map((line) => {
    const between = separator(line);
    const cells = splitCsvLine(line, between);
    // Only a thousands comma can part an amount, and only between commas.
    const rejoin = (at: number, extra: number) => (between === "," ? rejoinAmount(cells, at, extra) : cells);
    if (hasHeader) {
      const row = rejoin(amountIdx, cells.length - firstCells.length);
      return {
        label: row[labelIdx] ?? "",
        amount: row[amountIdx] ?? "",
        category: row[categoryIdx],
        portion: row[portionIdx],
      };
    }
    if (isCategoryKey(cells[0]) && cells.length >= 3) {
      const [category, label, amount, portion] = rejoin(2, cells.length);
      return { label, amount, category, portion };
    }
    const [label, amount = ""] = rejoin(1, cells.length);
    return { label, amount, category: undefined, portion: undefined };
  });
  const mark = markShown(read.map((r) => r.amount)) ?? readerMark;

  read.forEach((row, i) => {
    const lineNo = i + start + 1;
    const label = row.label.trim();
    const amount = readAmount(row.amount, mark);
    if (!label) {
      errors.push(`Line ${lineNo}: missing description.`);
      issues.push({ kind: "noName", line: lineNo });
      return;
    }
    if (amount === "none") {
      errors.push(`Line ${lineNo}: could not read an amount for “${label}”.`);
      issues.push({ kind: "noAmount", line: lineNo, label });
      return;
    }
    if (amount === "negative") {
      errors.push(
        `Line ${lineNo}: “${label}” is negative — add it under liabilities instead.`,
      );
      issues.push({ kind: "negative", line: lineNo, label });
      return;
    }
    const category = asCategory(row.category, label);
    rows.push({
      category,
      label: label.slice(0, 120),
      amount,
      zakatablePortion: readPortion(row.portion ?? "", mark) ?? defaultPortion(category),
    });
  });

  return { rows, errors, issues };
}

export const SAMPLE_CSV = `category,label,amount,zakatablePortion
bank,Chequing,9500,1
cash,Cash on hand,1500,1
gold,Gold coins,3200,1
stocks_longterm,Index funds,12000,0.3
`;
