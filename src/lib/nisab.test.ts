import { describe, expect, it } from "vitest";
import {
  TOLA_NISAB_GRAMS,
  gramsText,
  nisabGrams,
  nisabValue,
  nisabWeightLabel,
  usesTolaNisab,
} from "./nisab";
import { TOLA_GRAMS } from "./metals";
import { calculateZakat } from "./zakat";

describe("nisab weights", () => {
  it("is 595 g of silver and 85 g of gold, and the tola weights for rupees and taka", () => {
    expect(nisabGrams("USD")).toEqual({ silver: 595, gold: 85 });
    expect(nisabGrams(undefined)).toEqual({ silver: 595, gold: 85 });
    for (const code of ["PKR", "INR", "BDT", "pkr"]) {
      expect(usesTolaNisab(code)).toBe(true);
      expect(nisabGrams(code)).toEqual({ silver: 612.36, gold: 87.48 });
    }
    expect(usesTolaNisab("NPR")).toBe(false);
  });

  it("the tola weights are 52.5 tola of silver and 7.5 tola of gold", () => {
    expect(TOLA_NISAB_GRAMS.silver / TOLA_GRAMS).toBeCloseTo(52.5, 1);
    expect(TOLA_NISAB_GRAMS.gold / TOLA_GRAMS).toBeCloseTo(7.5, 1);
  });

  it("prices nisab by the currency's weights", () => {
    const prices = { goldPricePerGram: 30_000, silverPricePerGram: 300 };
    expect(nisabValue("silver", prices, "USD")).toBe(178_500);
    expect(nisabValue("silver", prices, "PKR")).toBeCloseTo(183_708, 6);
    expect(nisabValue("gold", prices, "BDT")).toBeCloseTo(2_624_400, 6);
  });

  it("the engine weighs rupees by the tola: a sum between the two is due in dollars, not in rupees", () => {
    const input = {
      assets: [{ category: "cash", label: "Savings", amount: 180_000 }],
      liabilities: [],
      prices: { goldPricePerGram: 30_000, silverPricePerGram: 300 },
      standard: "silver" as const,
      basis: "lunar" as const,
    };
    expect(calculateZakat({ ...input, currency: "USD" }).isDue).toBe(true);
    const rupees = calculateZakat({ ...input, currency: "PKR" });
    expect(rupees.isDue).toBe(false);
    expect(rupees.silverNisab).toBeCloseTo(183_708, 6);
  });

  it("writes a weight as the page's language does", () => {
    expect(gramsText(595, "en-CA")).toBe("595");
    expect(gramsText(612.36, "en-CA")).toBe("612.36");
    expect(gramsText(612.36, "fr-FR")).toBe("612,36");
    expect(gramsText(87.48, "ur-PK-u-nu-latn")).toBe("87.48");
  });

  it("labels the weight in English, in tola where nisab is reckoned by it", () => {
    expect(nisabWeightLabel("silver", "USD")).toBe("595 g");
    expect(nisabWeightLabel("silver", "PKR")).toBe("52.5 tola, 612.36 g");
    expect(nisabWeightLabel("gold", "INR")).toBe("7.5 tola, 87.48 g");
  });
});
