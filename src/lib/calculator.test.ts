import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CALC_FIELDS,
  computeDraft,
  currencyForLocale,
  decimalMarkFor,
  draftInMark,
  draftIsEmpty,
  draftToLedger,
  emptyDraft,
  inCurrency,
  parseAmount,
  plainNumber,
  parseDraft,
  parsePercent,
  parsePurity,
  ratesNeeded,
  readerMark,
  weightUnitOf,
  typedNumber,
  withDecimalMark,
  withPrices,
  withRates,
  type CalcDraft,
} from "./calculator";
import { CATEGORIES } from "./categories";

function draft(patch: Partial<CalcDraft>): CalcDraft {
  return { ...emptyDraft("CAD", "."), goldPrice: "90", silverPrice: "1.05", ...patch };
}

describe("parseAmount", () => {
  it.each([
    ["12500", 12500],
    ["12,500", 12500],
    ["12 500", 12500],
    ["$12,500.50", 12500.5],
    // The dot of a currency's name is not a decimal point.
    ["Rs. 5,000", 5000],
    ["Rs.500", 500],
    ["Rp. 1.250.000", 1250000],
    ["L.E. 1,500", 1500],
    ["500 ر.س", 500],
    ["1.50 kr.", 1.5],
    ["Rs .50", 0.5],
    ["1,234,567.89", 1234567.89],
    ["1.234.567", 1234567],
    ["1.234,56", 1234.56],
    ["12,5", 12.5],
    ["0.75", 0.75],
    ["", 0],
    ["abc", 0],
    ["-500", 0],
  ])("%s → %s", (raw, expected) => {
    expect(parseAmount(raw)).toBe(expected);
  });

  it("caps absurd figures", () => {
    expect(parseAmount("99999999999999999")).toBe(1e12);
  });

  it.each([
    // A small decimal-comma price must never become thousands.
    ["0,8812", null, 0.8812],
    ["0,881", null, 0.881],
    [",88", null, 0.88],
    ["12,3456", null, 12.3456],
    ["1,23,456", null, 123456], // lakh grouping
    ["12,", null, 12], // mid-typing
    // The one ambiguous shape follows the writer's locale.
    ["1,500", ".", 1500],
    ["1,500", ",", 1.5],
    ["1.500", ",", 1500],
    ["1.500", ".", 1.5],
    ["1.055", ".", 1.055], // a silver price per gram
    ["1,055", ",", 1.055],
  ] as const)("%s with decimal mark %s → %s", (raw, mark, expected) => {
    expect(parseAmount(raw, mark)).toBe(expected);
  });
});

describe("plainNumber", () => {
  it.each([
    ["500.000", ",", "500000"],
    ["1.250.000,75", ",", "1250000.75"],
    ["400,50", ",", "400.5"],
    ["1,500", ".", "1500"],
    ["1,500", ",", "1.5"],
    ["৫০০", ".", "500"],
    ["0", ".", "0"],
    // Nothing to send yet, not a zero.
    ["", ".", ""],
    ["-", ".", ""],
    [",", ",", ""],
    // The server says what is wrong with these.
    ["-500", ".", "-500"],
    ["9,999,999,999,999", ".", "9999999999999"],
    // A tiny rate, not "7.1e-7".
    ["0.00000071", ".", "0.00000071"],
  ] as const)("%s with decimal mark %s → %s", (raw, mark, expected) => {
    expect(plainNumber(raw, mark)).toBe(expected);
  });
});

describe("digits of other scripts", () => {
  it.each([
    ["١٢٥٠٠", 12500],
    ["١٢٬٥٠٠٫٧٥", 12500.75],
    ["۲۵۰۰۰", 25000], // Urdu and Persian digits
    ["٠٫٨٨", 0.88],
    ["৫০০০০", 50000], // Bengali
    ["৫,০০,০০০.৯", 500000.9],
    ["१२५००", 12500], // Hindi and Marathi
  ])("%s → %s", (raw, expected) => {
    expect(parseAmount(raw)).toBe(expected);
  });

  it("reads percentages and fineness typed in them", () => {
    expect(parsePercent("৩০", 0.25)).toBe(0.3);
    expect(parsePercent("٣٠", 0.25)).toBe(0.3);
    expect(parsePercent("٣٠٪", 0.25)).toBe(0.3);
    expect(parsePurity("٠٫٩١٦")).toBe(0.916);
  });
});

describe("decimalMarkFor", () => {
  it.each([
    ["en-CA", "."],
    ["en-PK", "."],
    ["de-DE", ","],
    ["fr-FR", ","],
    ["tr-TR", ","],
    ["id-ID", ","],
    [null, "."],
  ])("%s → %s", (locale, mark) => {
    expect(decimalMarkFor(locale)).toBe(mark);
  });
});

describe("parsePercent and parsePurity", () => {
  it("reads percentages with a fallback", () => {
    expect(parsePercent("30", 0.25)).toBe(0.3);
    expect(parsePercent("", 0.25)).toBe(0.25);
    expect(parsePercent("150", 0.25)).toBe(1);
    expect(parsePercent("x", 0.25)).toBe(0.25);
  });

  it("reads fineness written several ways", () => {
    expect(parsePurity("0.916")).toBe(0.916);
    expect(parsePurity("91.6")).toBeCloseTo(0.916, 6);
    expect(parsePurity("916")).toBeCloseTo(0.916, 6);
    expect(parsePurity("22k")).toBeCloseTo(22 / 24, 6);
    expect(parsePurity("18 kt")).toBeCloseTo(0.75, 6);
    expect(parsePurity("")).toBe(1);
  });
});

describe("computeDraft", () => {
  it("matches the README's worked example", () => {
    // Cash 10,000 + gold 3,000 + trading 5,000 − credit card 2,000.
    const out = computeDraft(
      draft({
        amounts: { cash: "10000", gold: "3000", trading: "5000" },
        debts: "2000",
      }),
    );
    expect(out.result.grossZakatable).toBe(18000);
    expect(out.result.netZakatable).toBe(16000);
    expect(out.result.nisab).toBeCloseTo(624.75, 6);
    expect(out.result.isDue).toBe(true);
    expect(out.result.zakatDue).toBe(400);
    expect(out.needsPrices).toBe(false);
  });

  it("applies the solar rate and the gold standard when chosen", () => {
    const out = computeDraft(
      draft({ amounts: { bank: "16000" }, standard: "gold", basis: "solar" }),
    );
    expect(out.result.nisab).toBe(7650);
    // 16,000 × 2.5% × 365.25 / 354.367 = 412.28 (the README once said 412.43).
    expect(out.result.zakatDue).toBeCloseTo(412.28, 2);
  });

  it("counts long-term shares at the chosen share, 25% by default", () => {
    const base = computeDraft(draft({ amounts: { longterm: "10000" } }));
    expect(base.result.grossZakatable).toBe(2500);
    const custom = computeDraft(
      draft({ amounts: { longterm: "10000" }, portions: { longterm: "40" } }),
    );
    expect(custom.result.grossZakatable).toBe(4000);
  });

  it("leaves worn jewellery out unless the user counts it", () => {
    const off = computeDraft(draft({ amounts: { jewellery: "5000" } }));
    expect(off.result.grossZakatable).toBe(0);
    const on = computeDraft(draft({ amounts: { jewellery: "5000" }, jewelleryCounted: true }));
    expect(on.result.grossZakatable).toBe(5000);
  });

  it("values metal by weight and fineness from the price per gram", () => {
    const out = computeDraft(
      draft({ byWeight: { gold: true }, grams: { gold: "100" }, purity: { gold: "22k" } }),
    );
    // 100 g × 22/24 × 90 = 8,250
    expect(out.result.grossZakatable).toBe(8250);
    expect(out.lines[0]).toMatchObject({ grams: 100, metal: "gold" });
  });

  it("flags missing prices instead of inventing a nisab", () => {
    const out = computeDraft({
      ...emptyDraft("PKR"),
      amounts: { cash: "500000" },
      byWeight: { gold: true },
      grams: { gold: "20" },
    });
    expect(out.needsPrices).toBe(true);
    expect(out.needsWeightPrice).toBe(true);
    expect(out.result.isDue).toBe(false);
  });

  it("reads a German draft the German way", () => {
    const out = computeDraft({
      ...emptyDraft("EUR", ","),
      goldPrice: "85,40",
      silverPrice: "0,88",
      amounts: { bank: "12.500" },
    });
    expect(out.result.nisab).toBeCloseTo(595 * 0.88, 6);
    expect(out.result.netZakatable).toBe(12500);
    expect(out.result.zakatDue).toBe(312.5);
  });

  it("caps an impossible weight at what the ledger accepts", () => {
    const out = computeDraft(
      draft({ byWeight: { gold: true }, grams: { gold: "20000000000" }, purity: { gold: "1" } }),
    );
    expect(out.lines[0].grams).toBe(1e7);
  });

  it("is below nisab when debts outweigh holdings", () => {
    const out = computeDraft(draft({ amounts: { cash: "500" }, debts: "800" }));
    expect(out.result.netZakatable).toBe(0);
    expect(out.result.isDue).toBe(false);
    expect(out.result.zakatDue).toBe(0);
  });

  it("knows when nothing has been entered", () => {
    expect(draftIsEmpty(emptyDraft())).toBe(true);
    expect(draftIsEmpty(draft({ debts: "10" }))).toBe(false);
  });
});

describe("parseDraft", () => {
  it("round-trips a draft", () => {
    const d = draft({ amounts: { cash: "1,000" }, byWeight: { silver: true }, grams: { silver: "50" } });
    expect(parseDraft(JSON.stringify(d))).toEqual(d);
  });

  it("rejects or repairs anything it cannot trust", () => {
    expect(parseDraft(null)).toBeNull();
    expect(parseDraft("{")).toBeNull();
    expect(parseDraft(JSON.stringify({ v: 2 }))).toBeNull();
    const repaired = parseDraft(
      JSON.stringify({
        v: 1,
        currency: "<script>",
        standard: "platinum",
        amounts: { cash: 5, bank: "200", hacked: "1" },
        byWeight: { gold: "yes" },
      }),
    );
    expect(repaired).toMatchObject({
      currency: "USD",
      standard: "silver",
      amounts: { bank: "200" },
      byWeight: {},
    });
  });
});

describe("draftToLedger", () => {
  it("turns the draft into rows the ledger import accepts", () => {
    const out = draftToLedger(
      draft({
        amounts: { bank: "9000", longterm: "1000" },
        byWeight: { jewellery: true },
        grams: { jewellery: "30" },
        purity: { jewellery: "0.75" },
        debts: "250",
      }),
    );
    expect(out.assets).toEqual([
      { category: "bank", label: "Money in the bank", amount: 9000, zakatablePortion: 1 },
      {
        category: "jewellery",
        label: "Gold jewellery you wear",
        amount: 2025,
        zakatablePortion: 0,
        grams: 30,
        purity: 0.75,
        metal: "gold",
      },
      {
        category: "stocks_longterm",
        label: "Long-term shares and funds",
        amount: 1000,
        zakatablePortion: 0.25,
      },
    ]);
    expect(out.liabilities).toEqual([{ label: "Debts due now", amount: 250, deductible: true }]);
  });

  it("names each line in the account's language, a registered account by its own words", () => {
    const typed = draft({ amounts: { bank: "9000" }, accounts: { rrsp: { balance: "10000" } } });
    const out = draftToLedger(typed, {
      fields: { bank: "Argent à la banque" },
      accounts: { rrsp: "REER ou FERR (RRSP, RRIF)" },
    });
    expect(out.assets.map((a) => a.label)).toEqual(["Argent à la banque", "REER ou FERR (RRSP, RRIF)"]);
    // Without words for the language, the English names stand.
    expect(draftToLedger(typed).assets.map((a) => a.label)).toEqual(["Money in the bank", "RRSP or RRIF (REER, FERR)"]);
  });

  it("uses only categories the ledger knows", () => {
    for (const f of CALC_FIELDS) expect(CATEGORIES[f.category]).toBeDefined();
  });
});

describe("currencyForLocale", () => {
  it.each([
    ["en-PK", "PKR"],
    ["ar-SA", "SAR"],
    ["ms-MY", "MYR"],
    ["en-GB", "GBP"],
    ["fr-FR", "EUR"],
    ["ar", "EGP"],
    ["xx-ZZ", "USD"],
    [null, "USD"],
  ])("%s → %s", (locale, currency) => {
    expect(currencyForLocale(locale)).toBe(currency);
  });
});

describe("weights in tola", () => {
  it("follows the currency until a unit is chosen", () => {
    expect(weightUnitOf({ currency: "PKR", weightUnit: null })).toBe("tola");
    expect(weightUnitOf({ currency: "GBP", weightUnit: null })).toBe("g");
    expect(weightUnitOf({ currency: "PKR", weightUnit: "g" })).toBe("g");
  });

  it("values a weight typed in tola at 11.6638 g each", () => {
    const tola = computeDraft(
      draft({
        currency: "PKR",
        goldPrice: "100",
        byWeight: { gold: true },
        grams: { gold: "2" },
        purity: { gold: "1" },
      }),
    );
    expect(tola.lines[0].grams).toBeCloseTo(23.3276, 4);
    expect(tola.lines[0].amount).toBeCloseTo(2332.76, 2);
    const grams = computeDraft(
      draft({ currency: "PKR", goldPrice: "100", byWeight: { gold: true }, grams: { gold: "2" }, purity: { gold: "1" }, weightUnit: "g" }),
    );
    expect(grams.lines[0].amount).toBe(200);
  });

  it("reads drafts saved before the choice existed as grams", () => {
    const old = JSON.stringify({ ...emptyDraft("PKR"), weightUnit: undefined });
    expect(parseDraft(old)?.weightUnit).toBe("g");
    expect(parseDraft(JSON.stringify(emptyDraft("PKR")))?.weightUnit).toBeNull();
    expect(parseDraft(JSON.stringify({ ...emptyDraft("PKR"), weightUnit: "tola" }))?.weightUnit).toBe("tola");
  });
});

describe("savings kept in another currency", () => {
  it("counts each like cash, at the rate typed", () => {
    const d = emptyDraft("CAD", ".");
    d.silverPrice = "1";
    d.goldPrice = "100";
    d.amounts.cash = "1000";
    d.foreign = [
      { currency: "PKR", amount: "100000", rate: "0.005" },
      { currency: "USD", amount: "200", rate: "1.4" },
      { currency: "EUR", amount: "50", rate: "" },
    ];
    const { result, lines } = computeDraft(d);
    expect(lines.filter((l) => l.key === "foreign").map((l) => l.amount)).toEqual([500, 280]);
    expect(result.netZakatable).toBe(1780);
  });

  it("looks every rate and price up again in another currency", () => {
    const cad = {
      ...draft({ pricesAsOf: "2026-12-22T10:00:00.000Z", amounts: { bank: "1000" } }),
      foreign: [
        { currency: "USD", amount: "10000", rate: "1.35" },
        { currency: "PKR", amount: "50000", rate: "0.0049" },
      ],
    };
    const pkr = inCurrency(cad, "PKR");
    expect(pkr).toMatchObject({ currency: "PKR", goldPrice: "", silverPrice: "", pricesAsOf: null, amounts: { bank: "1000" } });
    // Dollars need a rate again, and are missed until they have it; rupees now count as they are.
    expect(ratesNeeded(pkr)).toEqual(["USD"]);
    expect(computeDraft(pkr).needsRates).toBe(true);
    const counted = withRates(pkr, "PKR", { USD: 278.4321 });
    expect(computeDraft(counted).needsRates).toBe(false);
    expect(computeDraft(counted).lines.map((l) => [l.currency, l.amount])).toEqual([
      [undefined, 1000],
      ["USD", 2_784_320],
      ["PKR", 50_000],
    ]);
    // The same currency again changes nothing; an answer for another one is not used.
    expect(inCurrency(cad, "CAD")).toBe(cad);
    expect(withRates(pkr, "CAD", { USD: 1.35 })).toBe(pkr);
  });

  it("keeps a typed rate, and replaces one an earlier version made a thousand times too high", () => {
    const francs = (rate: string) => ({
      ...emptyDraft("XOF", ","),
      foreign: [{ currency: "EUR", amount: "100", rate }],
    });
    const rateAfter = (d: CalcDraft, today: Record<string, number>) => withRates(d, d.currency, today).foreign?.[0].rate;
    expect(rateAfter(francs("650"), { EUR: 655.957 })).toBe("650");
    expect(ratesNeeded(francs("650"))).toEqual([]);
    expect(rateAfter(francs("655.957"), { EUR: 655.957 })).toBe("655,957");
    // Typed in Indonesia with a point for thousands: right, and left as it is.
    const rupiah = { ...emptyDraft("IDR", ","), foreign: [{ currency: "USD", amount: "100", rate: "16.250" }] };
    expect(rateAfter(rupiah, { USD: 16312.5 })).toBe("16.250");
    // No rate to be had: nothing is guessed.
    expect(rateAfter(francs(""), {})).toBe("");
  });

  it("survives a round trip through storage, keeping at most six", () => {
    const d = emptyDraft("GBP", ".");
    d.foreign = Array.from({ length: 8 }, () => ({ currency: "BDT", amount: "10", rate: "0.0068" }));
    const back = parseDraft(JSON.stringify(d));
    expect(back?.foreign).toHaveLength(6);
    expect(back?.foreign?.[0]).toEqual({ currency: "BDT", amount: "10", rate: "0.0068" });
  });
});

describe("withDecimalMark", () => {
  it("writes a figure again for a language with the other decimal mark", () => {
    // The one case the mark decides: three digits after a single separator.
    expect(withDecimalMark("1,500", ".", ",")).toBe("1500");
    expect(parseAmount(withDecimalMark("1,500", ".", ","), ",")).toBe(1500);
    expect(withDecimalMark("1.500", ",", ".")).toBe("1500");
    expect(withDecimalMark("400,50", ",", ".")).toBe("400.5");
    expect(withDecimalMark("400.5", ".", ",")).toBe("400,5");
    expect(withDecimalMark("12 500,75", ",", ".")).toBe("12500.75");
  });

  it("leaves a figure alone when the mark is the same, or there is nothing to read", () => {
    expect(withDecimalMark("1,500", ".", ".")).toBe("1,500");
    expect(withDecimalMark("", ".", ",")).toBe("");
    expect(withDecimalMark("abc", ".", ",")).toBe("abc");
    expect(withDecimalMark("0", ".", ",")).toBe("0");
  });
});

describe("readerMark", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("is a comma where the page's language or the browser's writes one", () => {
    const mark = (page: string, browser: string) => {
      vi.stubGlobal("navigator", { language: browser });
      return readerMark(page);
    };
    expect(mark("id-ID", "en-US")).toBe(",");
    expect(mark("en-CA", "de-DE")).toBe(",");
    expect(mark("tr-TR", "tr-TR")).toBe(",");
    expect(mark("en-CA", "en-GB")).toBe(".");
    expect(mark("ar-u-nu-latn", "en-US")).toBe(".");
    // While the server draws the page there is no browser to ask.
    vi.stubGlobal("navigator", undefined);
    expect(readerMark("fr-FR")).toBe(",");
    expect(readerMark("en-CA")).toBe(".");
  });
});

describe("draftInMark", () => {
  const typedInEnglish: CalcDraft = {
    ...draft({
      goldPrice: "119.5",
      silverPrice: "1.526",
      amounts: { bank: "20,000", cash: "1,500", gold: "" },
      byWeight: { gold: true },
      grams: { gold: "12.125" },
      purity: { gold: "0.916" },
      portions: { longterm: "25.5" },
      debts: "2,250",
      given: "99.5",
      accounts: { tfsa: { balance: "8,000", cost: "10.5", cash: "2.5", contributions: "1,250" } },
    }),
    foreign: [{ currency: "USD", amount: "1,000", rate: "1.352" }],
  };

  it("keeps every figure what it was for a reader who types the other mark", () => {
    const turkish = draftInMark(typedInEnglish, ",");
    expect(turkish).toMatchObject({
      decimal: ",",
      goldPrice: "119,5",
      silverPrice: "1,526",
      amounts: { bank: "20000", cash: "1500", gold: "" },
      grams: { gold: "12,125" },
      debts: "2250",
      given: "99,5",
      accounts: { tfsa: { balance: "8000", cost: "10.5", cash: "2.5", contributions: "1250" } },
      foreign: [{ currency: "USD", amount: "1000", rate: "1,352" }],
    });
    expect(computeDraft(turkish)).toEqual(computeDraft(typedInEnglish));
    // And back again.
    expect(computeDraft(draftInMark(turkish, "."))).toEqual(computeDraft(typedInEnglish));
  });

  it("changes nothing for the same mark, but notes it where none was kept", () => {
    expect(draftInMark(typedInEnglish, ".")).toBe(typedInEnglish);
    const early = { ...typedInEnglish, decimal: null };
    expect(draftInMark(early, ".")).toEqual(typedInEnglish);
  });
});

describe("prices Mizan looks up", () => {
  // Three decimals after a single point is how Indonesian, Turkish and German
  // write thousands, so this price is the one that shows the mistake.
  const asOf = "2026-12-22T10:00:00.000Z";
  const saved = { bank: "20000" };

  it.each([",", ".", null] as const)("are read back as they are with decimal mark %s", (mark) => {
    for (const n of [1.543, 35123.456, 0.881, 134.5, 38000, 0.00000071]) {
      expect(parseAmount(typedNumber(n, mark), mark)).toBe(n);
    }
  });

  it("give the same nisab however the visitor writes decimals", () => {
    for (const mark of [",", "."] as const) {
      const draft = withPrices({ ...emptyDraft("EUR", mark), amounts: saved }, { gold: 119.5, silver: 1.543, asOf });
      const { result } = computeDraft(draft);
      expect(result.nisab).toBeCloseTo(595 * 1.543, 6);
      expect(result.zakatDue).toBe(500);
    }
  });

  it("kept by an earlier version with a point are put right, and typed ones left alone", () => {
    const kept = { ...emptyDraft("EUR", ","), amounts: saved, goldPrice: "119.5", silverPrice: "1.543" };
    const looked = parseDraft(JSON.stringify({ ...kept, pricesAsOf: asOf }))!;
    expect(computeDraft(looked).result.zakatDue).toBe(500);
    // Typed in Indonesia: thirty-five thousand, not thirty-five.
    const typed = parseDraft(JSON.stringify({ ...kept, silverPrice: "35.000", pricesAsOf: null }))!;
    expect(typed.silverPrice).toBe("35.000");
    expect(computeDraft(typed).result.nisab).toBe(595 * 35000);
  });
});
