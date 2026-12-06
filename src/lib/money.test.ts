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
});
