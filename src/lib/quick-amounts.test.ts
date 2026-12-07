import { describe, expect, it } from "vitest";
import { GOLD_DOLLARS_PER_GRAM, isRoughStep, perDollarFrom, roughAmounts, roundNice } from "./quick-amounts";

describe("roundNice", () => {
  it("picks the nearest 1, 2 or 5 with noughts", () => {
    expect(roundNice(138)).toBe(100);
    expect(roundNice(160)).toBe(200);
    expect(roundNice(690)).toBe(500);
    expect(roundNice(760)).toBe(1_000);
    expect(roundNice(28_000)).toBe(20_000);
    expect(roundNice(36_000)).toBe(50_000);
    expect(roundNice(31)).toBe(20);
    expect(roundNice(1)).toBe(1);
  });

  it("keeps round numbers as they are", () => {
    for (const n of [1, 2, 5, 10, 100, 200, 500, 1_000, 2_000, 5_000, 1_000_000]) {
      expect(roundNice(n)).toBe(n);
    }
  });

  it("gives nothing for nothing", () => {
    expect(roundNice(0)).toBe(0);
    expect(roundNice(-5)).toBe(0);
    expect(roundNice(Number.NaN)).toBe(0);
    expect(roundNice(Number.POSITIVE_INFINITY)).toBe(0);
  });
});

describe("roughAmounts", () => {
  it("offers dollars as they are", () => {
    expect(roughAmounts("cash", 1)).toEqual([100, 500, 2_000, 10_000]);
    expect(roughAmounts("bank", 1)).toEqual([1_000, 5_000, 20_000, 50_000]);
    expect(roughAmounts("debts", 1)).toEqual([100, 500, 2_000, 10_000]);
  });

  it("scales to each currency in round numbers", () => {
    // Rupees, about 280 to the dollar.
    expect(roughAmounts("cash", 280)).toEqual([20_000, 100_000, 500_000, 2_000_000]);
    // Rupiah, about 16,500 to the dollar.
    expect(roughAmounts("bank", 16_500)).toEqual([20_000_000, 100_000_000, 500_000_000, 1_000_000_000]);
    // Canadian dollars.
    expect(roughAmounts("cash", 1.38)).toEqual([100, 500, 2_000, 10_000]);
    // Kuwaiti dinars, worth more than a dollar.
    expect(roughAmounts("cash", 0.31)).toEqual([20, 200, 500, 2_000]);
  });

  it("always gives a rising list without repeats", () => {
    for (const rate of [0.27, 0.38, 0.75, 0.9, 1, 3.75, 4.2, 42, 88, 122, 1_500, 16_500, 42_000]) {
      for (const step of ["cash", "bank", "debts"] as const) {
        const list = roughAmounts(step, rate);
        expect(list.length).toBeGreaterThanOrEqual(3);
        for (let i = 1; i < list.length; i++) expect(list[i]).toBeGreaterThan(list[i - 1]);
      }
    }
  });

  it("offers nothing without a way to size them", () => {
    expect(roughAmounts("cash", null)).toEqual([]);
    expect(roughAmounts("cash", 0)).toEqual([]);
    expect(roughAmounts("cash", Number.NaN)).toEqual([]);
  });
});

describe("perDollarFrom", () => {
  it("uses the rate that came with the prices", () => {
    expect(perDollarFrom(280.5, 37_000)).toBe(280.5);
  });

  it("falls back to the price of gold", () => {
    expect(perDollarFrom(undefined, GOLD_DOLLARS_PER_GRAM * 4)).toBe(4);
    expect(perDollarFrom(0, GOLD_DOLLARS_PER_GRAM)).toBe(1);
  });

  it("is unknown without either", () => {
    expect(perDollarFrom(null, 0)).toBeNull();
    expect(perDollarFrom(undefined, Number.NaN)).toBeNull();
  });
});

describe("isRoughStep", () => {
  it("is true only for the money questions", () => {
    expect(isRoughStep("cash")).toBe(true);
    expect(isRoughStep("bank")).toBe(true);
    expect(isRoughStep("debts")).toBe(true);
    expect(isRoughStep("gold")).toBe(false);
    expect(isRoughStep("more")).toBe(false);
    expect(isRoughStep("toString")).toBe(false);
  });
});
