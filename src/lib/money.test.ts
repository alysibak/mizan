import { describe, expect, it } from "vitest";
import { formatMoney } from "./money";

describe("formatMoney", () => {
  it("writes money as people do: whole amounts without .00, cents as two digits", () => {
    expect(formatMoney(1500, "CAD")).toBe("$1,500");
    expect(formatMoney(2720.52, "CAD")).toBe("$2,720.52");
    expect(formatMoney(2720.5, "CAD")).toBe("$2,720.50");
  });

  it("shows two digits of cents whatever the currency's own default", () => {
    // Newer Unicode data gives the rupee no decimals by default.
    expect(formatMoney(419896.8, "PKR", "en")).toMatch(/419,896\.80$/);
    expect(formatMoney(1234.5, "JPY", "en")).toMatch(/1,234\.50$/);
    expect(formatMoney(36000, "PKR", "en")).toMatch(/36,000$/);
  });

  it("writes a change with its plus or minus, as the language places them", () => {
    expect(formatMoney(300, "CAD", "en-CA", { signed: true })).toBe("+$300");
    expect(formatMoney(-300, "CAD", "en-CA", { signed: true })).toBe("-$300");
    expect(formatMoney(0, "CAD", "en-CA", { signed: true })).toBe("$0");
    // Right to left, the plus carries the same marks as the minus, so both
    // sit on the same side of the number.
    const plus = formatMoney(3000, "SAR", "ar-u-nu-latn", { signed: true });
    const minus = formatMoney(-3000, "SAR", "ar-u-nu-latn", { signed: true });
    expect(plus.replace("+", "-")).toBe(minus);
    // Urdu keeps the plus with the number, left to right, behind a mark.
    expect(formatMoney(3000, "PKR", "ur-PK-u-nu-latn", { signed: true })).toMatch(/^\u200e\+Rs\s3,000$/);
  });
});
