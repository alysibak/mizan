import { describe, it, expect } from "vitest";
import { MAX_MISSED_YEARS, missedZakat, parseTally, tallyAmounts, tallyLeft } from "./missed";

describe("missedZakat", () => {
  it("owes 2.5% of each year's savings, added up", () => {
    expect(missedZakat([10000, 8000, 0])).toMatchObject({
      valid: true,
      perYear: [250, 200, 0],
      total: 450,
      perMonth: 450,
    });
  });

  it("spreads the total over months without falling short", () => {
    const plan = missedZakat([4000], 3);
    expect(plan.total).toBe(100);
    expect(plan.perMonth).toBe(33.34);
    expect(plan.perMonth * 3).toBeGreaterThanOrEqual(plan.total);
    expect(missedZakat([4800], 12).perMonth).toBe(10);
  });

  it("asks for at least one year above nothing, and sensible numbers", () => {
    expect(missedZakat([]).valid).toBe(false);
    expect(missedZakat([0, 0]).valid).toBe(false);
    expect(missedZakat([-5]).valid).toBe(false);
    expect(missedZakat([Number.NaN]).valid).toBe(false);
    expect(missedZakat([1000], 0).valid).toBe(false);
    expect(missedZakat(Array(MAX_MISSED_YEARS + 1).fill(1000)).valid).toBe(false);
    expect(missedZakat(Array(MAX_MISSED_YEARS).fill(1000)).total).toBe(1500);
  });
});

describe("the tally kept in the browser", () => {
  const kept = { years: "2", same: "8,500", different: false, each: [], months: 1, given: "100" };

  it("is read with the decimal mark it was typed with, on a page in any language", () => {
    // Typed in English: eight and a half thousand a year, not eight and a half.
    const raw = JSON.stringify({ ...kept, decimal: "." });
    expect(tallyAmounts(parseTally(raw, ","))).toEqual([8500, 8500]);
    expect(tallyLeft(parseTally(raw, ","))).toEqual({ due: 425, left: 325 });
    expect(tallyLeft(parseTally(raw, "."))).toEqual({ due: 425, left: 325 });
  });

  it("from before the mark was kept is read with the page's", () => {
    expect(tallyAmounts(parseTally(JSON.stringify(kept), "."))).toEqual([8500, 8500]);
    expect(tallyAmounts(parseTally(JSON.stringify({ ...kept, same: "8.500" }), ","))).toEqual([8500, 8500]);
  });

  it("owes nothing until there is a year and an amount", () => {
    expect(tallyLeft(parseTally(null, "."))).toBeNull();
    expect(tallyLeft(parseTally("{oops", ","))).toBeNull();
    expect(tallyLeft(parseTally(JSON.stringify({ ...kept, given: "1,000", decimal: "." }), "."))).toEqual({ due: 425, left: 0 });
  });
});
