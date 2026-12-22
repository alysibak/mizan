import { test, expect, type Page } from "@playwright/test";

// The same digits mean different amounts in different places: "1.526" is one
// and a half to one reader and fifteen hundred to another. These checks hold
// Mizan to one reading: the one the person, or the price source, meant.

/** Today's gold and silver per gram, by currency; anything else has no price. */
async function metalPrices(page: Page, prices: Record<string, { gold: number; silver: number }>) {
  await page.route("**/api/metals?*", (route) => {
    const currency = new URL(route.request().url()).searchParams.get("currency") ?? "";
    const p = prices[currency];
    return p
      ? route.fulfill({ json: { currency, goldPricePerGram: p.gold, silverPricePerGram: p.silver, source: "test" } })
      : route.fulfill({ status: 503, json: { error: "none" } });
  });
}

/** Today's exchange rates, as "EUR-XOF": 655.957; anything else has none. */
async function exchangeRates(page: Page, rates: Record<string, number>) {
  await page.route("**/api/fx?*", (route) => {
    const asked = new URL(route.request().url()).searchParams;
    const [from, to] = [asked.get("from") ?? "", asked.get("to") ?? ""];
    const rate = rates[`${from}-${to}`];
    return rate
      ? route.fulfill({ json: { from, to, rate } })
      : route.fulfill({ status: 503, json: { error: "none" } });
  });
}

test.describe("in a browser that writes decimals with a comma", () => {
  test.describe("in France", () => {
    test.use({ locale: "fr-FR" });

    test("a price with three decimals is not read as thousands", async ({ page }) => {
      await metalPrices(page, { EUR: { gold: 119.5, silver: 1.526 } });
      await page.goto("/fr/calculator");
      await expect(page.locator("#calc-silver-price")).toHaveValue("1,526");
      await page.locator("#calc-bank").fill("20 000");
      // 595 g of silver is 907.97 €, not 907,970 €.
      await expect(page.locator("#result")).toContainText(/500\s€/);
      await expect(page.locator("#result")).toContainText(/907,97\s€/);

      // The same on the guide's answer and in My zakat, from the same figures.
      await page.goto("/fr/guide?answer");
      await expect(page.locator("#guide-step")).toContainText(/500\s€/);
      await page.goto("/fr/my");
      await expect(page.locator("#this-year")).toContainText(/500\s€/);
    });

    test("figures kept by an earlier version, with the price as it came, are put right", async ({ page }) => {
      await page.addInitScript(() => {
        localStorage.setItem(
          "mizan-calculator-v1",
          JSON.stringify({
            v: 1, currency: "EUR", decimal: ",", goldPrice: "119.5", silverPrice: "1.526",
            pricesAsOf: new Date().toISOString(), standard: "silver", basis: "lunar", amounts: { bank: "20000" },
          }),
        );
        localStorage.setItem("mizan-guide-v1", JSON.stringify({ at: "result", n: 6, total: 6, have: ["bank"] }));
      });
      await page.goto("/fr");
      await expect(page.getByRole("region", { name: "Bon retour" })).toContainText(/500\s€/);
    });
  });

  test.describe("in Senegal", () => {
    test.use({ locale: "fr-SN" });

    test("savings in euros are counted at 655.957 francs each, not 655,957", async ({ page }) => {
      await metalPrices(page, { XOF: { gold: 78000.5, silver: 1012.25 } });
      await exchangeRates(page, { "EUR-XOF": 655.957 });
      await page.goto("/fr/calculator?currency=XOF");
      await page.getByText("Autres types de biens").click();
      await page.getByRole("button", { name: "Ajouter de l’argent dans une autre monnaie" }).click();
      await page.locator("#foreign-0-currency").selectOption("EUR");
      await expect(page.locator("#foreign-0-rate")).toHaveValue("655,957");
      await page.locator("#foreign-0-amount").fill("2000");
      // 2,000 € is 1,311,914 francs; 2.5% is 32,797.85.
      await expect(page.locator("#result")).toContainText(/1\s311\s914/);
      await expect(page.locator("#result")).toContainText(/32\s797,85/);
    });
  });
});
