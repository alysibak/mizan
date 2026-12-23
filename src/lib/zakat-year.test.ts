import { describe, expect, it } from "vitest";
import { computeDraft, emptyDraft, figuresMark, parseDraft, withPrices, type CalcDraft } from "./calculator";
import { EMPTY_MY, parseMy, type MyZakat, type ZakatDay } from "./my-zakat";
import {
  closeThisYear,
  dropPayment,
  notePayment,
  recordLeft,
  reopenYear,
  settleYear,
  typeTotal,
  yearNow,
  type Kept,
  type YearNow,
} from "./zakat-year";

// 1 Ramadan by Umm al-Qura: 18 February 2026 (1447), 8 February 2027 (1448)
// and 28 January 2028 (1449).
const RAMADAN: ZakatDay = { month: 9, day: 1 };

const on = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d, 10);
};

/**
 * One phone through the years: US$19,000 in cash and 10 g of gold, so
 * US$500 is due with gold at 100. Everything is kept as the browser keeps
 * it, as text, between one day and the next.
 */
class Phone {
  private kept: { my: string; draft: string };
  constructor(my: Partial<MyZakat> = {}, draft: Partial<CalcDraft> = {}) {
    const figures: CalcDraft = {
      ...withPrices(emptyDraft("USD", "."), { gold: 100, silver: 1, asOf: null }),
      amounts: { cash: "19000" },
      byWeight: { gold: true },
      grams: { gold: "10" },
      purity: { gold: "1" },
      ...draft,
    };
    this.kept = { my: JSON.stringify({ ...EMPTY_MY, ...my }), draft: JSON.stringify(figures) };
  }
  get my() {
    return parseMy(this.kept.my);
  }
  get draft() {
    return parseDraft(this.kept.draft)!;
  }
  figures(change: Partial<CalcDraft>) {
    this.kept.draft = JSON.stringify({ ...this.draft, ...change });
  }
  gold(price: number) {
    this.figures({ goldPrice: String(price) });
  }
  zakatDay(zd: ZakatDay) {
    this.kept.my = JSON.stringify({ ...this.my, zakatDay: zd });
  }
  now(day: string): YearNow {
    return yearNow(this.my, this.draft, computeDraft(this.draft).result.zakatDue, on(day));
  }
  /** "$500 of $500 for 1448", as the page would say it. */
  says(day: string): string {
    const { year } = this.now(day);
    const status = year.closed ? "closed" : year.closes !== null ? `closes ${year.closes}` : "ahead";
    return `${year.given} of ${year.due} for ${year.hijriYear}, ${status}`;
  }
  private keep(next: Kept) {
    this.kept = { my: JSON.stringify(next.my), draft: JSON.stringify({ ...this.draft, ...next.giving }) };
  }
  give(amount: number, day: string, when = day) {
    this.keep(notePayment(this.now(day), this.draft, { day: when, amount, to: "" }, on(day)));
  }
  type(total: string, day: string) {
    this.keep(typeTotal(this.now(day), this.draft, total, on(day)));
  }
  drop(id: string, day: string) {
    this.keep(dropPayment(this.now(day), this.draft, id, on(day)));
  }
  close(day: string) {
    this.keep(closeThisYear(this.now(day), this.draft, on(day)));
  }
  reopen(day: string): boolean {
    const next = reopenYear(this.now(day), this.draft, on(day));
    if (next) this.keep(next);
    return next !== null;
  }
  record(day: string) {
    return this.now(day).my.history.map((h) => `${h.hijriYear}: ${h.given} of ${h.due}`);
  }
}

describe("zakat given on its day", () => {
  it("is all that is asked, until the next day is two months away", () => {
    const phone = new Phone({ zakatDay: RAMADAN });
    expect(phone.says("2027-02-08")).toBe("0 of 500 for 1448, closes 1448");
    expect(phone.now("2027-02-08").year.since).toBe(0);
    phone.give(500, "2027-02-08");
    expect(phone.says("2027-02-08")).toBe("500 of 500 for 1448, closes 1448");
    phone.close("2027-02-08");
    for (const day of ["2027-02-08", "2027-04-20", "2027-08-01", "2027-11-28"]) {
      expect(phone.says(day), day).toBe("500 of 500 for 1448, closed");
    }
    // 60 days before 28 January 2028.
    expect(phone.says("2027-11-29")).toBe("0 of 500 for 1449, ahead");
    expect(phone.says("2028-01-28")).toBe("0 of 500 for 1449, closes 1449");
    expect(phone.record("2028-01-28")).toEqual(["1448: 500 of 500"]);
  });

  it("is not asked for again when gold moves, closed or not", () => {
    const phone = new Phone({ zakatDay: RAMADAN });
    phone.give(300, "2027-02-08");
    phone.gold(120);
    // Part of it is given: the rest is at today's price.
    expect(phone.says("2027-02-15")).toBe("300 of 505 for 1448, closes 1448");
    phone.give(205, "2027-02-15");
    phone.gold(140);
    expect(phone.says("2027-02-20")).toBe("505 of 505 for 1448, closes 1448");
    phone.close("2027-02-20");
    phone.gold(160);
    expect(phone.says("2027-03-20")).toBe("505 of 505 for 1448, closed");
    expect(phone.now("2027-03-20").year.changed).toBe(false);
  });

  it("is short again if the figures were wrong, once the year is opened again", () => {
    const phone = new Phone({ zakatDay: RAMADAN });
    phone.give(500, "2027-02-08");
    phone.figures({ amounts: { cash: "23000" } });
    expect(phone.says("2027-02-10")).toBe("500 of 600 for 1448, closes 1448");
    phone.figures({ amounts: { cash: "19000" } });
    phone.close("2027-02-10");
    // A bank account left out, remembered after closing.
    phone.figures({ amounts: { cash: "23000" } });
    const { year } = phone.now("2027-02-12");
    expect(year.closed).toMatchObject({ given: 500, due: 500 });
    expect(year.changed).toBe(true);
    expect(phone.reopen("2027-02-12")).toBe(true);
    expect(phone.says("2027-02-12")).toBe("500 of 600 for 1448, closes 1448");
    phone.give(100, "2027-02-12");
    phone.close("2027-02-12");
    expect(phone.record("2027-02-12")).toEqual(["1448: 600 of 600"]);
    // Two months on, what is new is the next year's.
    expect(phone.says("2027-06-01")).toBe("600 of 600 for 1448, closed");
    expect(phone.reopen("2027-06-01")).toBe(false);
    phone.figures({ amounts: { cash: "27000" } });
    expect(phone.says("2027-06-01")).toBe("0 of 700 for 1449, ahead");
  });
});

describe("zakat given before its day", () => {
  it("counts on the day, when only what is missing is asked for", () => {
    const phone = new Phone({ zakatDay: RAMADAN });
    phone.give(500, "2027-01-20");
    expect(phone.says("2027-01-20")).toBe("500 of 500 for 1448, ahead");
    phone.gold(200);
    expect(phone.says("2027-02-08")).toBe("500 of 525 for 1448, closes 1448");
    phone.give(25, "2027-02-08");
    phone.close("2027-02-08");
    expect(phone.record("2027-02-08")).toEqual(["1448: 525 of 525"]);
  });

  it("counts even where the year was closed too soon, as the page once allowed", () => {
    const early = { hijriYear: 1448, currency: "USD", due: 500, given: 500, closed: "2027-01-20" };
    const phone = new Phone({ zakatDay: RAMADAN, history: [early] });
    expect(phone.says("2027-01-21")).toBe("500 of 500 for 1448, ahead");
    expect(phone.says("2027-02-08")).toBe("500 of 500 for 1448, closes 1448");
    phone.gold(200);
    phone.give(25, "2027-02-09");
    expect(phone.says("2027-02-09")).toBe("525 of 525 for 1448, closes 1448");
    phone.close("2027-02-09");
    expect(phone.record("2027-02-09")).toEqual(["1448: 525 of 525"]);
    // Long after its day, a year closed early is a year closed.
    const later = new Phone({ zakatDay: RAMADAN, history: [early] });
    expect(later.says("2027-05-01")).toBe("500 of 500 for 1448, closed");
  });

  it("can be a share a month, from soon after the last day", () => {
    const phone = new Phone({ zakatDay: RAMADAN });
    phone.give(500, "2027-02-08");
    phone.close("2027-02-08");
    phone.give(50, "2027-03-01");
    expect(phone.says("2027-03-01")).toBe("50 of 500 for 1449, ahead");
    for (const day of ["2027-04-01", "2027-06-01", "2027-08-01", "2027-10-01", "2027-12-01"]) phone.give(50, day);
    expect(phone.says("2028-01-28")).toBe("300 of 500 for 1449, closes 1449");
    expect(phone.record("2028-01-28")).toEqual(["1448: 500 of 500"]);
  });
});

describe("a year that was never closed", () => {
  it("goes into the record by itself, and is not taken for the next one's", () => {
    const phone = new Phone({ zakatDay: RAMADAN });
    phone.give(500, "2027-02-10");
    expect(phone.says("2027-04-09")).toBe("500 of 500 for 1448, closes 1448");
    expect(phone.says("2027-04-10")).toBe("500 of 500 for 1448, closed");
    // Figures brought up to date for the next year do not open the last one.
    phone.figures({ amounts: { cash: "27000" } });
    expect(phone.says("2027-06-01")).toBe("0 of 700 for 1449, ahead");
    expect(phone.record("2027-06-01")).toEqual(["1448: 500 of 500"]);
    expect(phone.says("2028-01-20")).toBe("0 of 700 for 1449, ahead");
    phone.give(700, "2028-01-28");
    phone.close("2028-01-28");
    expect(phone.record("2028-01-28")).toEqual(["1448: 500 of 500", "1449: 700 of 700"]);
  });

  it("stays owed when it was given in part, then is kept with what was left", () => {
    const phone = new Phone({ zakatDay: RAMADAN });
    phone.type("300", "2027-02-10");
    expect(phone.says("2027-07-01")).toBe("300 of 500 for 1448, closes 1448");
    expect(phone.now("2027-07-01").year.since).toBe(143);
    phone.figures({ amounts: { cash: "27000" } });
    expect(phone.says("2027-12-01")).toBe("0 of 700 for 1449, ahead");
    const { my } = phone.now("2027-12-01");
    expect(recordLeft(my.history[0])).toBe(200);
    expect(settleYear(my, 1448).history[0]).toMatchObject({ given: 500, due: 500 });
    expect(recordLeft(settleYear(my, 1448).history[0])).toBe(0);
  });

  it("is still found years later", () => {
    const phone = new Phone({ zakatDay: RAMADAN });
    phone.give(500, "2027-02-10");
    expect(phone.says("2029-01-17")).toBe("0 of 500 for 1450, closes 1450");
    expect(phone.record("2029-01-17")).toEqual(["1448: 500 of 500"]);
  });

  it("dates a total typed before its day was kept by when the prices were", () => {
    const phone = new Phone({ zakatDay: RAMADAN }, { given: "500", pricesAsOf: "2027-02-09T09:00:00.000Z" });
    expect(phone.says("2027-02-12")).toBe("500 of 500 for 1448, closes 1448");
    expect(phone.says("2028-01-20")).toBe("0 of 500 for 1449, ahead");
    // With nothing to date it by, it is this year's.
    const typed = new Phone({ zakatDay: RAMADAN }, { given: "500" });
    expect(typed.says("2028-01-20")).toBe("500 of 500 for 1449, ahead");
  });
});

describe("zakat given late", () => {
  it("is counted in days since its day, for two months", () => {
    const phone = new Phone({ zakatDay: RAMADAN });
    expect(phone.now("2027-02-18").year.since).toBe(10);
    expect(phone.now("2027-04-09").year.since).toBe(60);
    expect(phone.now("2027-04-10").year.since).toBeNull();
    expect(new Phone().now("2027-02-18").year.since).toBeNull();
  });

  it("can be closed for the day that passed, when it is all given months after", () => {
    const phone = new Phone({ zakatDay: RAMADAN });
    expect(phone.says("2027-03-10")).toBe("0 of 500 for 1448, closes 1448");
    phone.give(500, "2027-04-20");
    expect(phone.says("2027-04-20")).toBe("500 of 500 for 1449, closes 1448");
    phone.gold(200);
    expect(phone.says("2027-04-21")).toBe("500 of 500 for 1449, closes 1448");
    phone.close("2027-04-21");
    expect(phone.says("2027-04-21")).toBe("500 of 500 for 1448, closed");
    expect(phone.says("2028-01-28")).toBe("0 of 525 for 1449, closes 1449");
  });

  it("left open, is given ahead for the next day", () => {
    const phone = new Phone({ zakatDay: RAMADAN });
    for (const day of ["2027-04-20", "2027-05-20", "2027-06-20"]) phone.give(150, day);
    phone.give(50, "2027-07-01");
    expect(phone.says("2027-07-01")).toBe("500 of 500 for 1449, ahead");
  });

  it("noted after closing, however early it was given, is for the next year", () => {
    const phone = new Phone({ zakatDay: RAMADAN });
    phone.give(500, "2027-02-08");
    phone.close("2027-02-08");
    phone.give(20, "2027-02-12", "2027-02-05");
    expect(phone.says("2027-02-12")).toBe("20 of 500 for 1449, ahead");
  });
});

describe("the year's name", () => {
  it("is the one its day fell in, whenever it is closed", () => {
    // 15 Dhul-Hijjah 1448 is 21 May 2027; 1 Muharram 1449 is 6 June.
    const phone = new Phone({ zakatDay: { month: 12, day: 15 } });
    phone.give(500, "2027-05-22");
    phone.close("2027-06-10");
    expect(phone.record("2027-06-10")).toEqual(["1448: 500 of 500"]);
    phone.give(500, "2028-05-10");
    phone.close("2028-05-12");
    expect(phone.record("2028-05-12")).toEqual(["1448: 500 of 500", "1449: 500 of 500"]);
  });

  it("follows a zakat day that is changed", () => {
    const phone = new Phone({ zakatDay: RAMADAN });
    phone.give(500, "2027-02-08");
    phone.close("2027-02-08");
    // 1 Muharram 1449, 6 June 2027.
    phone.zakatDay({ month: 1, day: 1 });
    expect(phone.says("2027-03-10")).toBe("500 of 500 for 1448, closed");
    expect(phone.says("2027-06-06")).toBe("0 of 500 for 1449, closes 1449");
    // Later in the same Islamic year: what was given counts for that day.
    phone.zakatDay({ month: 12, day: 10 });
    expect(phone.says("2027-03-10")).toBe("500 of 500 for 1448, ahead");
  });
});

describe("with no zakat day", () => {
  it("a closed year lasts until the next is two months away", () => {
    const phone = new Phone();
    phone.give(500, "2026-10-20");
    expect(phone.says("2026-10-20")).toBe("500 of 500 for 1448, closes 1448");
    phone.close("2026-10-20");
    expect(phone.says("2027-08-09")).toBe("500 of 500 for 1448, closed");
    expect(phone.says("2027-08-11")).toBe("0 of 500 for 1449, closes 1449");
    phone.figures({ amounts: { cash: "23000" } });
    expect(phone.says("2026-10-25")).toBe("500 of 600 for 1448, closed");
    expect(phone.says("2027-03-01")).toBe("0 of 600 for 1449, closes 1449");
  });

  it("two years never share a name, and one left open is kept", () => {
    const phone = new Phone();
    phone.give(500, "2026-10-20");
    phone.close("2026-10-20");
    phone.give(100, "2026-11-01");
    expect(phone.says("2026-11-01")).toBe("100 of 500 for 1449, closes 1449");
    expect(phone.record("2027-10-01")).toEqual(["1448: 500 of 500", "1449: 100 of 500"]);
    expect(phone.says("2027-10-01")).toBe("0 of 500 for 1450, closes 1450");
  });

  it("closed by mistake, it can be opened again", () => {
    const phone = new Phone();
    phone.type("500", "2026-10-20");
    phone.close("2026-10-20");
    expect(phone.reopen("2026-10-22")).toBe(true);
    expect(phone.says("2026-10-22")).toBe("500 of 500 for 1448, closes 1448");
    phone.type("", "2026-10-22");
    expect(phone.says("2026-10-22")).toBe("0 of 500 for 1448, closes 1448");
    expect(phone.draft.noted).toBeUndefined();
  });
});

describe("what is kept", () => {
  it("payments and the total change together", () => {
    const phone = new Phone({ zakatDay: RAMADAN });
    phone.give(300, "2027-02-08");
    phone.give(100, "2027-02-09");
    expect(phone.draft.given).toBe("400");
    expect(phone.draft.noted).toEqual({ since: "2027-02-08", last: "2027-02-09", due: 500, figures: 500 });
    phone.drop(phone.my.payments[0].id, "2027-02-10");
    expect(phone.draft.given).toBe("100");
    phone.drop(phone.my.payments[0].id, "2027-02-10");
    expect(phone.draft.given).toBe("");
    expect(phone.my.payments).toEqual([]);
  });

  it("nothing is asked to be kept until something has changed", () => {
    const phone = new Phone({ zakatDay: RAMADAN });
    phone.give(500, "2027-02-08");
    expect(phone.now("2027-02-20").tidied).toBe(false);
    expect(phone.now("2027-04-20").tidied).toBe(true);
    // Kept with the next change: the old year in the record, its payments gone from the list.
    phone.type("50", "2027-12-20");
    expect(phone.my.history).toHaveLength(1);
    expect(phone.my.payments).toEqual([]);
    expect(phone.now("2027-12-20").tidied).toBe(false);
    expect(phone.says("2027-12-20")).toBe("50 of 500 for 1449, ahead");
  });

  it("a year closed before the figures were noted with it is told apart by its amount", () => {
    const old = { hijriYear: 1448, currency: "USD", due: 500, given: 500, closed: "2027-02-08" };
    const phone = new Phone({ zakatDay: RAMADAN, history: [old] });
    expect(phone.says("2027-06-01")).toBe("500 of 500 for 1448, closed");
    phone.figures({ amounts: { cash: "21000" } });
    expect(phone.says("2027-03-01")).toBe("500 of 550 for 1448, closed");
    expect(phone.says("2027-06-01")).toBe("0 of 550 for 1449, ahead");
  });

  it("a year closed in another currency is left as it is", () => {
    const phone = new Phone({ zakatDay: RAMADAN });
    phone.give(500, "2027-02-08");
    phone.close("2027-02-08");
    phone.figures({ currency: "CAD" });
    const now = phone.now("2027-02-10");
    expect(now.year.closed).toMatchObject({ currency: "USD", given: 500 });
    expect(now.year.changed).toBe(true);
    expect(phone.reopen("2027-02-10")).toBe(false);
  });
});

describe("figuresMark", () => {
  const phone = new Phone();
  it("stays when prices and rates move, and changes with a figure", () => {
    const draft = { ...phone.draft, foreign: [{ currency: "CAD", amount: "1000", rate: "0.7" }] };
    const mark = figuresMark(draft);
    expect(figuresMark({ ...draft, goldPrice: "321", silverPrice: "9" })).toBe(mark);
    expect(figuresMark({ ...draft, foreign: [{ currency: "CAD", amount: "1000", rate: "0.8" }] })).toBe(mark);
    expect(figuresMark({ ...draft, foreign: [{ currency: "CAD", amount: "1100", rate: "0.7" }] })).not.toBe(mark);
    expect(figuresMark({ ...draft, grams: { gold: "11" } })).not.toBe(mark);
    expect(figuresMark({ ...draft, debts: "200" })).not.toBe(mark);
    expect(figuresMark({ ...draft, basis: "solar" })).not.toBe(mark);
  });

  it("is the same for a reader who types the other decimal mark", () => {
    const comma = parseDraft(JSON.stringify({ ...phone.draft, decimal: ",", grams: { gold: "10,5" }, purity: { gold: "1" } }))!;
    const point = parseDraft(JSON.stringify({ ...phone.draft, decimal: ".", grams: { gold: "10.5" }, purity: { gold: "1" } }))!;
    expect(figuresMark(comma)).toBe(figuresMark(point));
  });
});
