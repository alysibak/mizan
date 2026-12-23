import { describe, expect, it } from "vitest";
import { formatMoney, moneyParts } from "./money";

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

  it("keeps a currency written after the amount whole when the language reads right to left", () => {
    // Without the isolate, Arabic's "1,500 CA$" shows as "$CA 1,500".
    expect(formatMoney(1500, "CAD", "ar-u-nu-latn")).toBe("\u200f1,500\u00a0\u2068CA$\u2069");
    expect(formatMoney(2720.52, "SAR", "ar-u-nu-latn")).toBe("\u200f2,720.52\u00a0\u2068ر.س.\u2069\u200f");
    // Written before the amount, as in Urdu, it already reads in one run.
    expect(formatMoney(1500, "CAD", "ur-PK-u-nu-latn")).toBe("CA$1,500");
    // Left to right, nothing is added.
    expect(formatMoney(1500, "CAD", "fr-FR")).not.toMatch(/[\u2068\u2069]/);
    expect(formatMoney(1500, "CAD", "bn-BD-u-nu-latn")).not.toMatch(/[\u2068\u2069]/);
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
      // moneyParts marks the piece to keep whole; formatMoney writes the marks in.
      expect(text(moneyParts(n, c, l))).toBe(formatMoney(n, c, l).replace("-", "\u2212").replace(/[\u2068\u2069]/g, ""));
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
