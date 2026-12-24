import { describe, expect, it } from "vitest";
import { formatMoney, moneyLocale, moneyParts } from "./money";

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
    expect(formatMoney(-300, "CAD", "en-CA", { signed: true })).toBe("\u2212$300");
    expect(formatMoney(0, "CAD", "en-CA", { signed: true })).toBe("$0");
    // Right to left, the plus carries the same marks as the minus, so both
    // sit on the same side of the number.
    const plus = formatMoney(3000, "SAR", "ar-u-nu-latn", { signed: true });
    const minus = formatMoney(-3000, "SAR", "ar-u-nu-latn", { signed: true });
    expect(plus.replace("+", "\u2212")).toBe(minus);
    // Urdu keeps the plus with the number, left to right, behind a mark.
    expect(formatMoney(3000, "PKR", "ur-PK-u-nu-latn", { signed: true })).toMatch(/^\u200e\+Rs\s3,000$/);
  });
});

describe("moneyParts", () => {
  const text = (parts: { text: string }[]) => parts.map((p) => p.text).join("");

  it("sets the currency and the cents apart from the whole amount", () => {
    expect(moneyParts(558.01, "CAD", "en-CA")).toEqual([
      { text: "$", quiet: true },
      { text: "558", quiet: false },
      { text: ".01", quiet: true },
    ]);
  });

  it("reads as formatMoney does, with a true minus", () => {
    for (const [n, c, l] of [
      [22320.52, "CAD", "fr-FR"],
      [1500, "USD", "en-CA"],
      [-1800, "CAD", "ar-u-nu-latn"],
      [419896.8, "INR", "ur-PK-u-nu-latn"],
    ] as const) {
      expect(text(moneyParts(n, c, l))).toBe(formatMoney(n, c, l).replace("-", "\u2212"));
    }
  });

  it("keeps the cents of a whole amount when asked, so a column lines up", () => {
    expect(text(moneyParts(11000, "CAD", "en-CA", { cents: "always" }))).toBe("$11,000.00");
    expect(moneyParts(11000, "CAD", "en-CA", { cents: "always" }).at(-1)).toEqual({ text: ".00", quiet: true });
  });

  it("keeps a currency written after the amount whole, apart from the space beside it", () => {
    const parts = moneyParts(-1800, "CAD", "ar-u-nu-latn");
    expect(parts.filter((p) => p.isolate).map((p) => p.text)).toEqual(["CA$"]);
    expect(parts.at(-2)).toEqual({ text: "\u00a0", quiet: true });
    // Written before the amount, as in Urdu, it reads in one run with it.
    expect(moneyParts(558.01, "CAD", "ur-PK-u-nu-latn").some((p) => p.isolate)).toBe(false);
  });

  it("keeps a minus sign with the amount", () => {
    expect(moneyParts(-1800, "CAD", "en-CA")[0]).toEqual({ text: "\u2212", quiet: false });
  });
});

describe("money written where it is spent", () => {
  it("writes a currency the way its language does where it is spent", () => {
    // Lakhs in India, "Rs" in Pakistan, "RM" in Malaysia, rather than a bare code.
    expect(formatMoney(1234567.5, "INR", "en-CA")).toBe("₹12,34,567.50");
    expect(formatMoney(36000, "PKR", "en-CA")).toMatch(/^Rs\s36,000$/);
    expect(formatMoney(2500, "MYR", "en-CA")).toMatch(/^RM\s2,500$/);
    expect(formatMoney(5000, "NGN", "en-CA")).toBe("₦5,000");
    expect(formatMoney(12000, "DZD", "fr-FR")).toMatch(/^12\s000\sDA$/);
    expect(formatMoney(12000, "CAD", "fr-FR")).toMatch(/^12\s000\s\$$/);
  });

  it("keeps other dollars marked, so a Canadian never takes one for their own", () => {
    expect(formatMoney(300, "CAD", "en-CA")).toBe("$300");
    expect(formatMoney(300, "USD", "en-CA")).toBe("US$300");
    expect(formatMoney(300, "AUD", "en-CA")).toBe("A$300");
  });

  it("leaves a currency whose country writes numbers with other marks", () => {
    // South Africa writes "R 1 234,50": a decimal comma among the app's points.
    expect(formatMoney(1234.5, "ZAR", "en-CA")).toMatch(/^ZAR\s1,234\.50$/);
  });

  it("writes a sum in another currency as the account's own sums are", () => {
    // A Pakistani rupee account with savings in Mauritian rupees: one "Rs" only.
    expect(formatMoney(1000, "MUR", "en-CA", { home: "PKR" })).toMatch(/^MUR\s1,000$/);
    expect(formatMoney(1000, "MUR", "en-CA")).toMatch(/^Rs\s1,000$/);
    // Rupees on a Canadian account are written the Canadian way.
    expect(formatMoney(1000, "PKR", "en-CA", { home: "CAD" })).toMatch(/^PKR\s1,000$/);
    const text = moneyParts(1000, "MUR", "en-CA", { home: "PKR" }).map((p) => p.text).join("");
    expect(text).toBe(formatMoney(1000, "MUR", "en-CA", { home: "PKR" }));
  });

  it("leaves every other language, and any other English, as it is", () => {
    expect(moneyLocale("ur-PK-u-nu-latn", "INR")).toBe("ur-PK-u-nu-latn");
    expect(moneyLocale("ar-u-nu-latn", "DZD")).toBe("ar-u-nu-latn");
    expect(moneyLocale("en", "INR")).toBe("en");
    expect(moneyLocale("en-CA", "EUR")).toBe("en-CA");
  });
});
