import { describe, expect, it } from "vitest";
import { holdingHistory, holdingMoves, holdingOf, parseHoldings, trendShape, trendSteps, type DayTotal, type Holding } from "./trend";

const day = (d: string, own: number, currency = "CAD"): DayTotal => ({ day: d, own, currency });
const year = { start: "2026-01-18", end: "2026-12-24", currency: "CAD" };

describe("trendSteps", () => {
  it("starts with the whole carried in from before the year, then each day it changed", () => {
    const rows = [day("2025-11-02", 26000), day("2025-12-30", 28300), day("2026-03-01", 29800), day("2026-06-12", 31250)];
    expect(trendSteps(rows, year)).toEqual([
      { day: "2026-01-18", value: 28300 },
      { day: "2026-03-01", value: 29800 },
      { day: "2026-06-12", value: 31250 },
    ]);
  });

  it("begins on the first day kept when nothing was kept before the year", () => {
    expect(trendSteps([day("2026-04-02", 100), day("2026-05-02", 150)], year)).toEqual([
      { day: "2026-04-02", value: 100 },
      { day: "2026-05-02", value: 150 },
    ]);
  });

  it("lets a day kept on the year's first day say more than the one carried in", () => {
    expect(trendSteps([day("2025-12-01", 100), day("2026-01-18", 120), day("2026-02-01", 130)], year)).toEqual([
      { day: "2026-01-18", value: 120 },
      { day: "2026-02-01", value: 130 },
    ]);
  });

  it("adds nothing for a day that came to the same, in whatever order the rows come", () => {
    const rows = [day("2026-05-01", 200), day("2026-02-01", 200), day("2026-03-01", 200.001), day("2026-08-01", 250)];
    expect(trendSteps(rows, year)).toEqual([
      { day: "2026-02-01", value: 200 },
      { day: "2026-08-01", value: 250 },
    ]);
  });

  it("leaves out days kept in another currency, and days after the last", () => {
    const rows = [day("2026-02-01", 5000, "USD"), day("2026-03-01", 7000), day("2026-12-25", 9000)];
    expect(trendSteps(rows, year)).toEqual([{ day: "2026-03-01", value: 7000 }]);
  });
});

describe("trendShape", () => {
  it("draws steps from the first day to the last, fitting the figures with room at each edge", () => {
    const shape = trendShape(
      [
        { day: "2026-01-01", value: 100 },
        { day: "2026-01-11", value: 115 },
      ],
      { start: "2026-01-01", end: "2026-01-21" },
    );
    // 15 is less than a quarter of 115, so the box spans 28.75 and a little more, centred on the two.
    expect(shape.points).toEqual([
      { x: 0, y: 71 },
      { x: 500, y: 29 },
    ]);
    expect(shape.line).toBe("M0 71H500V29H1000");
    expect(shape.last).toEqual({ x: 1000, y: 29 });
  });

  it("stops the line at today, with the rest of the year still ahead", () => {
    const shape = trendShape(
      [
        { day: "2026-01-01", value: 100 },
        { day: "2026-01-06", value: 50 },
      ],
      { start: "2026-01-01", end: "2026-01-21", through: "2026-01-11" },
    );
    // Halved: the change fills the box but for its edges.
    expect(shape.line).toBe("M0 9.7H250V90.3H500");
    expect(shape.last).toEqual({ x: 500, y: 90.3 });
    expect(shape.x("2026-01-21")).toBe(1000);
  });

  it("keeps a small change small, and a whole that never moved, or came to nothing, inside the box", () => {
    const small = trendShape(
      [
        { day: "2026-01-01", value: 5000 },
        { day: "2026-01-02", value: 5010 },
      ],
      { start: "2026-01-01", end: "2026-01-03" },
    ).points;
    expect(Math.abs(small[0].y - small[1].y)).toBeLessThan(1);
    expect(trendShape([{ day: "2026-01-01", value: 200 }], { start: "2026-01-01", end: "2026-01-02" }).points[0].y).toBe(50);
    expect(trendShape([{ day: "2026-01-01", value: 0 }, { day: "2026-01-02", value: 0 }], { start: "2026-01-01", end: "2026-01-02" }).line).toBe(
      "M0 100H1000V100H1000",
    );
    expect(trendShape([], { start: "2026-01-01", end: "2026-01-02" })).toMatchObject({ line: "", points: [], last: null });
  });
});

describe("holdings behind the steps", () => {
  const cash: Holding = { id: "cash", category: "cash", label: "Cash at home", amount: 1200 };
  const bank: Holding = { id: "bank", category: "bank", label: "Chequing", amount: 8605 };
  const gold: Holding = { id: "gold", category: "gold", label: "Gold coins", amount: 6600, basis: "g:50:0.999:gold" };
  const usd: Holding = { id: "usd", category: "bank", label: "US savings", amount: 1360, basis: "fx:USD:1000" };

  it("carries each step's holdings, and keeps a step's own when the whole comes to the same", () => {
    const moved = [{ ...cash, amount: 700 }, { ...bank, amount: 9105 }];
    const steps = trendSteps(
      [
        { day: "2025-12-01", currency: "CAD", own: 9805, holdings: [cash, bank] },
        { day: "2026-01-10", currency: "CAD", own: 9805, holdings: moved },
        { day: "2026-02-01", currency: "CAD", own: 10_000, holdings: null },
      ],
      { start: "2026-01-01", end: "2026-03-01", currency: "CAD" },
    );
    expect(steps).toEqual([
      { day: "2026-01-01", value: 9805, holdings: [cash, bank] },
      { day: "2026-02-01", value: 10_000 },
    ]);
  });

  it("gives a step kept without its holdings those of a later day with the same whole", () => {
    const steps = trendSteps(
      [
        { day: "2026-02-01", currency: "CAD", own: 9805 },
        { day: "2026-03-01", currency: "CAD", own: 9805, holdings: [cash, bank] },
      ],
      { start: "2026-01-01", end: "2026-04-01", currency: "CAD" },
    );
    expect(steps).toEqual([{ day: "2026-02-01", value: 9805, holdings: [cash, bank] }]);
  });

  it("says what each holding did, largest first, adding up to the move", () => {
    const moves = holdingMoves(
      [cash, bank, gold, usd, { id: "car", category: "receivables", label: "Loan to Ali", amount: 2000 }],
      [
        { ...cash, amount: 1500, label: "Cash in the drawer" },
        bank,
        { ...gold, amount: 6720.52 },
        { ...usd, amount: 1371.1 },
        { id: "new", category: "investments", label: "Index fund", amount: 4000 },
      ],
    );
    expect(moves).toEqual([
      { id: "new", label: "Index fund", category: "investments", by: 4000, kind: "added" },
      { id: "car", label: "Loan to Ali", category: "receivables", by: -2000, kind: "removed" },
      { id: "cash", label: "Cash in the drawer", category: "cash", by: 300, kind: "changed" },
      { id: "gold", label: "Gold coins", category: "gold", by: 120.52, kind: "price" },
      { id: "usd", label: "US savings", category: "bank", by: 11.1, kind: "rate" },
    ]);
    const sum = moves.reduce((t, m) => t + m.by, 0);
    expect(sum).toBeCloseTo(1500 + 8605 + 6720.52 + 1371.1 + 4000 - (1200 + 8605 + 6600 + 1360 + 2000), 2);
  });

  it("knows a restored holding by its kind and name", () => {
    const restored = [
      { ...cash, id: "cash-2", amount: 1500 },
      { ...bank, id: "bank-2" },
      { ...bank, id: "bank-3", label: "Savings", amount: 300 },
    ];
    expect(holdingMoves([cash, bank], restored)).toEqual([
      { id: "cash-2", label: "Cash at home", category: "cash", by: 300, kind: "changed" },
      { id: "bank-3", label: "Savings", category: "bank", by: 300, kind: "added" },
    ]);
  });

  it("counts a new weight as the person's change, not the price's", () => {
    const [move] = holdingMoves([gold], [{ ...gold, amount: 7920, basis: "g:60:0.999:gold" }]);
    expect(move.kind).toBe("changed");
  });

  it("leaves out holdings that came to the same, and empty ones added or removed", () => {
    expect(
      holdingMoves(
        [cash, { id: "zero", category: "cash", label: "Old wallet", amount: 0 }],
        [{ ...cash, amount: 1200.001 }, { id: "z2", category: "cash", label: "New wallet", amount: 0 }],
      ),
    ).toEqual([]);
  });

  it("keeps what a holding was entered as", () => {
    expect(
      holdingOf({ id: "g", category: "gold", label: "Ring", amount: 900, grams: 7.5, purity: 0.75, metal: "gold", foreignCurrency: null, foreignAmount: null }),
    ).toEqual({ id: "g", category: "gold", label: "Ring", amount: 900, basis: "g:7.5:0.75:gold" });
    expect(holdingOf({ id: "u", category: "bank", label: "US savings", amount: 1360, foreignCurrency: "USD", foreignAmount: 1000 })).toEqual({
      id: "u",
      category: "bank",
      label: "US savings",
      amount: 1360,
      basis: "fx:USD:1000",
    });
    expect(holdingOf({ id: "c", category: "cash", label: "Cash", amount: 50 })).toEqual({ id: "c", category: "cash", label: "Cash", amount: 50 });
  });

  it("reads kept holdings back, and nothing from anything else", () => {
    expect(parseHoldings(JSON.stringify([cash, gold]))).toEqual([cash, gold]);
    expect(parseHoldings(null)).toBeNull();
    expect(parseHoldings("not json")).toBeNull();
    expect(parseHoldings(JSON.stringify({ id: "x" }))).toBeNull();
    expect(parseHoldings(JSON.stringify([{ ...cash, amount: "1200" }]))).toBeNull();
    expect(parseHoldings(JSON.stringify([{ ...cash, basis: 5 }]))).toBeNull();
  });
});

describe("holdingHistory", () => {
  const bank: Holding = { id: "bank", category: "bank", label: "Chequing", amount: 6760 };
  const gold: Holding = { id: "gold", category: "gold", label: "Gold coins", amount: 2180, basis: "g:20:0.916:gold" };
  const loan: Holding = { id: "loan", category: "receivables", label: "Loan to my brother", amount: 800 };
  const window = { start: "2026-01-18", today: "2026-12-24", currency: "CAD" };
  const kept = (day: string, holdings: Holding[], currency = "CAD"): DayTotal => ({
    day,
    currency,
    own: holdings.reduce((t, h) => t + h.amount, 0),
    holdings,
  });
  const rows = [
    kept("2025-12-01", [bank, gold]),
    kept("2026-02-01", [{ ...bank, amount: 8180 }, gold]),
    kept("2026-03-01", [{ ...bank, amount: 8180 }, { ...gold, amount: 2395 }, loan]),
    kept("2026-04-01", [{ ...bank, amount: 8180 }, { ...gold, amount: 2395 }, loan], "USD"),
  ];
  const live = [{ ...bank, amount: 9500 }, { ...gold, amount: 2395 }, loan];

  it("starts with the figure carried into the year, then each day it changed, ending today", () => {
    expect(holdingHistory(rows, live, "bank", window)).toEqual([
      { day: "2026-01-18", amount: 6760, by: null, kind: null },
      { day: "2026-02-01", amount: 8180, by: 1420, kind: "changed" },
      { day: "2026-12-24", amount: 9500, by: 1320, kind: "changed" },
    ]);
  });

  it("says when a weighed holding moved with the price, and leaves out today when it is the same", () => {
    expect(holdingHistory(rows, live, "gold", window)).toEqual([
      { day: "2026-01-18", amount: 2180, by: null, kind: null },
      { day: "2026-03-01", amount: 2395, by: 215, kind: "price" },
    ]);
  });

  it("begins on the day a holding was added", () => {
    expect(holdingHistory(rows, live, "loan", window)).toEqual([{ day: "2026-03-01", amount: 800, by: null, kind: "added" }]);
  });

  it("knows a restored holding by kind and name, but never as another one still held", () => {
    const restored = [{ ...bank, id: "bank-2", amount: 9500 }, { ...bank, id: "bank-3", amount: 50 }];
    expect(holdingHistory([kept("2026-02-01", [{ ...bank, amount: 8180 }])], restored, "bank-2", window).map((e) => e.amount)).toEqual([
      8180, 9500,
    ]);
    const both = [{ ...bank, amount: 9500 }, { ...bank, id: "bank-3", amount: 50 }];
    expect(holdingHistory([kept("2026-02-01", [{ ...bank, amount: 8180 }])], both, "bank-3", window)).toEqual([
      { day: "2026-12-24", amount: 50, by: null, kind: "added" },
    ]);
  });

  it("has nothing for a holding no longer held, and calls no first figure an addition without a day before to say so", () => {
    expect(holdingHistory(rows, live, "gone", window)).toEqual([]);
    expect(holdingHistory([{ day: "2026-02-01", currency: "CAD", own: 5 }], live, "bank", window)).toEqual([
      { day: "2026-12-24", amount: 9500, by: null, kind: null },
    ]);
    expect(holdingHistory([kept("2026-02-01", [bank])], live, "bank", window).map((e) => e.kind)).toEqual([null, "changed"]);
  });
});
