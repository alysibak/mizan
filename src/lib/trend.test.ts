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

  it("leaves out days kept in another currency, and days after the last", () => {
    const rows = [day("2026-02-01", 5000, "USD"), day("2026-03-01", 7000), day("2026-12-25", 9000)];
    expect(trendSteps(rows, year)).toEqual([{ day: "2026-03-01", value: 7000 }]);
  });
});

describe("trendShape", () => {
  it("draws steps from the first day to the last, with nothing at the bottom", () => {
    const shape = trendShape(
      [
        { day: "2026-01-01", value: 100 },
        { day: "2026-01-11", value: 115 },
      ],
      { start: "2026-01-01", end: "2026-01-21" },
    );
    // 115 is the highest, drawn a little below the top: 115 / (115 × 1.15) of the way up.
    expect(shape.points).toEqual([
      { x: 0, y: 24.4 },
      { x: 500, y: 13 },
    ]);
    expect(shape.line).toBe("M0 24.4H500V13H1000");
    expect(shape.area).toBe("M0 24.4H500V13H1000V100H0Z");
    expect(shape.last).toEqual({ x: 1000, y: 13 });
  });

  it("stops the line at today, with the rest of the year still ahead", () => {
    const shape = trendShape(
      [
        { day: "2026-01-01", value: 100 },
        { day: "2026-01-06", value: 50 },
      ],
      { start: "2026-01-01", end: "2026-01-21", through: "2026-01-11" },
    );
    expect(shape.line).toBe("M0 13H250V56.5H500");
    expect(shape.last).toEqual({ x: 500, y: 56.5 });
    expect(shape.x("2026-01-21")).toBe(1000);
  });

  it("keeps a whole that never moved, or came to nothing, inside the box", () => {
    expect(trendShape([{ day: "2026-01-01", value: 0 }, { day: "2026-01-02", value: 0 }], { start: "2026-01-01", end: "2026-01-02" }).line).toBe(
      "M0 100H1000V100H1000",
    );
    expect(trendShape([], { start: "2026-01-01", end: "2026-01-02" })).toMatchObject({ line: "", area: "", points: [], last: null });
  });
});
