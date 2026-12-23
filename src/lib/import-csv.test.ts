import { describe, it, expect } from "vitest";
import { parseAssetCsv, guessCategory } from "./import-csv";

describe("guessCategory", () => {
  it("maps common bank and broker labels", () => {
    expect(guessCategory("Chequing")).toBe("bank");
    expect(guessCategory("TFSA brokerage")).toBe("stocks_longterm");
    expect(guessCategory("Bitcoin")).toBe("crypto");
    expect(guessCategory("Gold coins")).toBe("gold");
    expect(guessCategory("RRSP pension")).toBe("pension");
  });
});

describe("parseAssetCsv", () => {
  it("reads a headered export", () => {
    const { rows, errors } = parseAssetCsv(`category,label,amount
bank,Chequing,9,500.00
gold,Coins,3200`);
    expect(errors).toEqual([]);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      category: "bank",
      label: "Chequing",
      amount: 9500,
    });
  });

  it("reads label,amount with inferred category", () => {
    const { rows, errors } = parseAssetCsv(`Wealthsimple TFSA,12000
Petty cash,80`);
    expect(errors).toEqual([]);
    expect(rows[0].category).toBe("stocks_longterm");
    expect(rows[0].amount).toBe(12000);
    expect(rows[1].category).toBe("cash");
  });

  it("applies a zakatable portion column", () => {
    const { rows } = parseAssetCsv(
      `category,label,amount,portion
stocks_longterm,Index,10000,0.25`,
    );
    expect(rows[0].zakatablePortion).toBe(0.25);
  });
});

describe("parseAssetCsv safety", () => {
  it("refuses negative and bracketed amounts instead of counting debts as wealth", () => {
    const { rows, errors } = parseAssetCsv(`label,amount
Overdraft,-500
Visa,(250.00)
Chequing,$1,200.50`);
    expect(rows).toEqual([
      expect.objectContaining({ label: "Chequing", amount: 1200.5 }),
    ]);
    expect(errors).toHaveLength(2);
    expect(errors[0]).toMatch(/negative/);
  });

  it("reads a percent sign as a percentage", () => {
    const { rows } = parseAssetCsv(`category,label,amount,portion
stocks_longterm,Index,1000,1%
stocks_longterm,Fund,1000,30
stocks_longterm,ETF,1000,0.4`);
    expect(rows.map((r) => r.zakatablePortion)).toEqual([0.01, 0.3, 0.4]);
  });

  it("uses the supplied default portion for school-aware categories", () => {
    const { rows } = parseAssetCsv("Gold necklace,800", () => 1);
    expect(rows[0]).toMatchObject({ category: "jewellery", zakatablePortion: 1 });
  });
});

describe("figures as each place writes them", () => {
  const amounts = (text: string, mark?: "." | ",") =>
    parseAssetCsv(text, undefined, mark).rows.map((r) => r.amount);

  it("reads rows pasted from a spreadsheet the way the reader writes numbers", () => {
    expect(amounts("Tabungan\t500.000", ",")).toEqual([500000]);
    expect(amounts("Savings\t500.000", ".")).toEqual([500]);
    expect(amounts("Savings\t1,500", ".")).toEqual([1500]);
    expect(amounts("Épargne\t400,50", ",")).toEqual([400.5]);
  });

  it("goes by the figures themselves where they show their decimal mark", () => {
    // An English export opened by an Indonesian reader, and the other way round.
    expect(amounts('label,amount\nSavings,"1,500"\nChequing,1200.50', ",")).toEqual([1500, 1200.5]);
    expect(amounts("Tabungan\t500.000\nKas\t1.250.000", ".")).toEqual([500000, 1250000]);
    // Rows that disagree show nothing: the reader's own way it is.
    expect(amounts("A\t1200.50\nB\t400,50\nC\t1.500", ",")).toEqual([1200.5, 400.5, 1500]);
  });

  it("reads a file with semicolons, as saved where the comma is the decimal mark", () => {
    const { rows, errors } = parseAssetCsv(`label;amount;portion
Compte courant;1.234,56;1
Fonds;10.000;0,3
Livret, joint;400,5;`);
    expect(errors).toEqual([]);
    expect(rows.map((r) => [r.label, r.amount, r.zakatablePortion])).toEqual([
      ["Compte courant", 1234.56, 1],
      ["Fonds", 10000, 0.3],
      ["Livret, joint", 400.5, 1],
    ]);
  });

  it("reads a currency beside the figure, and other digits", () => {
    const { rows, errors } = parseAssetCsv(`Savings,"Rs. 5,000"
Committee,Rs. 25,000/-
Current,1,200.50 CAD
নগদ,৫,০০০`);
    expect(errors).toEqual([]);
    expect(rows.map((r) => r.amount)).toEqual([5000, 25000, 1200.5, 5000]);
  });

  it("keeps a figure below zero out, however its minus is written", () => {
    const { rows, issues } = parseAssetCsv("Card\t\u2212500\nLoan\t500-\nVisa\t(1.250,00)", undefined, ",");
    expect(rows).toEqual([]);
    expect(issues.map((i) => i.kind)).toEqual(["negative", "negative", "negative"]);
  });
});

describe("columns after the amount", () => {
  it("does not run a date into the figure before it", () => {
    const { rows } = parseAssetCsv(`label,amount,date
Savings,500,2026-01-01
Chequing,12,500.75,2026-01-01`);
    expect(rows.map((r) => r.amount)).toEqual([500, 12500.75]);
  });

  it("finds the portion after an unquoted thousands comma", () => {
    const { rows } = parseAssetCsv(`category,label,amount,portion
bank,Savings,12,500,0.5`);
    expect(rows[0]).toMatchObject({ amount: 12500, zakatablePortion: 0.5 });
  });
});

describe("headerless thousands", () => {
  it("rejoins unquoted thousands separators", () => {
    const { rows, errors } = parseAssetCsv(`Chequing,1,234.56
bank,Savings,12,500,0.5
Brokerage,1,000,000
Cash,80`);
    expect(errors).toEqual([]);
    expect(rows.map((r) => [r.label, r.amount])).toEqual([
      ["Chequing", 1234.56],
      ["Savings", 12500],
      ["Brokerage", 1000000],
      ["Cash", 80],
    ]);
    expect(rows[1]).toMatchObject({ category: "bank", zakatablePortion: 0.5 });
  });

  it("still reads category,label,amount rows", () => {
    const { rows } = parseAssetCsv("gold,Coins,3200");
    expect(rows[0]).toMatchObject({ category: "gold", label: "Coins", amount: 3200 });
  });
});
