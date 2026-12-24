import { describe, expect, it } from "vitest";
import { trendShape, trendSteps, type DayTotal } from "./trend";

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

  it("begins with the first figure entered, not the nothing kept while setting up", () => {
    expect(trendSteps([day("2026-03-01", 0), day("2026-03-02", 8000), day("2026-05-01", 9000)], year)).toEqual([
      { day: "2026-03-02", value: 8000 },
      { day: "2026-05-01", value: 9000 },
    ]);
    expect(trendSteps([day("2025-12-01", 0), day("2026-03-02", 8000)], year)).toEqual([{ day: "2026-03-02", value: 8000 }]);
    expect(trendSteps([day("2026-03-01", 0)], year)).toEqual([]);
    // Coming to nothing later on is a change like any other.
    expect(trendSteps([day("2026-03-01", 500), day("2026-04-01", 0)], year)).toEqual([
      { day: "2026-03-01", value: 500 },
      { day: "2026-04-01", value: 0 },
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
