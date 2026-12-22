import { test, expect, type Page } from "@playwright/test";
import { calcCurrency, daysAgo, registerAndSetUp, uniqueEmail } from "./helpers";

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

test.describe("changing the main currency", () => {
  const PRICES = {
    CAD: { gold: 200, silver: 2 },
    PKR: { gold: 38000, silver: 540 },
    USD: { gold: 145, silver: 1.5 },
  };
  /** Ten thousand US dollars, kept by someone who counts in Canadian ones. */
  const inDollars = () =>
    localStorage.setItem(
      "mizan-calculator-v1",
      JSON.stringify({
        v: 1, currency: "CAD", decimal: ".", goldPrice: "200", silverPrice: "2", pricesAsOf: new Date().toISOString(),
        standard: "silver", basis: "lunar", amounts: { bank: "5000" },
        foreign: [{ currency: "USD", amount: "10000", rate: "1.35" }],
      }),
    );

  test("asks again for the rate of savings kept abroad", async ({ page }) => {
    await metalPrices(page, PRICES);
    await exchangeRates(page, { "USD-CAD": 1.35, "USD-PKR": 278.4321 });
    await page.goto("/calculator?currency=CAD");
    await page.getByText("More kinds of wealth").click();
    await page.getByRole("button", { name: "Add money in another currency" }).click();
    await expect(page.locator("#foreign-0-rate")).toHaveValue("1.35");
    await page.locator("#foreign-0-amount").fill("10000");
    await expect(page.locator("#result")).toContainText("$13,500");

    // At the old rate, ten thousand dollars would be 13,500 rupees.
    await calcCurrency(page, "PKR");
    await expect(page.locator("#foreign-0-rate")).toHaveValue("278.432");
    await expect(page.locator("#result")).toContainText(/Money in another currency \(USD\)\D*2,784,320/);

    // In dollars they are simply dollars: counted, with no rate to type.
    await calcCurrency(page, "USD");
    await expect(page.locator("#foreign-0-rate")).toHaveCount(0);
    await expect(page.locator("#result")).toContainText(/Money in another currency \(USD\)\D*10,000/);
    await expect(page.locator("#result").getByText("US$250", { exact: true })).toBeVisible();
  });

  test("on the shop page keeps no price or rate from the old one", async ({ page }) => {
    await exchangeRates(page, { "USD-PKR": 278.4321 });
    let answerPkr = () => {};
    const asked = new Promise<void>((resolve) => (answerPkr = resolve));
    await page.route("**/api/metals?*", async (route) => {
      const currency = new URL(route.request().url()).searchParams.get("currency") as keyof typeof PRICES;
      if (currency === "PKR") await asked;
      const p = PRICES[currency];
      await route.fulfill({ json: { currency, goldPricePerGram: p.gold, silverPricePerGram: p.silver, source: "test" } });
    });
    await page.addInitScript(inDollars);
    await page.goto("/shop");
    await expect(page.locator("#tool-currency")).toHaveValue("CAD");
    await expect(page.getByText("$1,190").first()).toBeVisible();
    await page.locator("#tool-currency").selectOption("PKR");

    // Until the rupee prices arrive there are none: Canadian ones would put
    // the nisab at 1,225 rupees, and zakat on almost anyone.
    const kept = () => page.evaluate(() => JSON.parse(localStorage.getItem("mizan-calculator-v1")!));
    expect(await kept()).toMatchObject({ currency: "PKR", goldPrice: "", silverPrice: "", pricesAsOf: null });
    answerPkr();
    await expect(page.getByRole("listitem").filter({ hasText: "Money in USD" })).toContainText("2,784,320");
    await expect.poll(async () => (await kept()).foreign).toEqual([{ currency: "USD", amount: "10000", rate: "278.432" }]);
  });

  test("says so where a rate cannot be had, rather than leaving the money out in silence", async ({ page }) => {
    await metalPrices(page, PRICES);
    await exchangeRates(page, {});
    await page.addInitScript(inDollars);
    await page.goto("/calculator?currency=PKR");
    await expect(page.locator("#foreign-0-amount")).toHaveValue("10000");
    await expect(page.locator("#result")).toContainText("Today's rate could not be loaded. Type the rate yourself.");
    await page.locator("#foreign-0-rate").fill("280");
    await expect(page.locator("#result")).not.toContainText("could not be loaded");
    await expect(page.locator("#result")).toContainText("2,800,000");
  });

  test("in Settings brings its own gold and silver prices", async ({ page }) => {
    await registerAndSetUp(page, { email: uniqueEmail("rupees"), hawlStart: daysAgo(30), amount: "3000" });
    await metalPrices(page, { PKR: PRICES.PKR });
    await page.goto("/settings#how-counted");
    const part = page.locator("#how-counted");
    if (!(await page.locator("#currency").isVisible())) await part.locator("summary").click();
    await page.selectOption("#currency", "PKR");
    await expect(part.getByRole("status")).toContainText(/gold \D*38,000, silver \D*540 a gram/);

    // Chosen by mistake: the saved prices come back with the saved currency.
    await page.selectOption("#currency", "CAD");
    await expect(page.locator("#goldPricePerGram")).toHaveValue("120");
    await expect(page.locator("#silverPricePerGram")).toHaveValue("1.5");

    // Kept at the Canadian price of silver, the minimum would be 919 rupees
    // and 3,000 above it.
    await page.selectOption("#currency", "PKR");
    await expect(part.getByRole("status")).toContainText("38,000");
    await part.getByRole("button", { name: "Save" }).click();
    await expect(part.getByText("Saved.")).toBeVisible();
    await page.goto("/zakat");
    await expect(page.locator("main")).toContainText("330,674.40");
    await expect(page.locator("main")).not.toContainText("918.54");

    // No source for the next one: the boxes open, empty, to be typed.
    await page.goto("/settings#how-counted");
    if (!(await page.locator("#currency").isVisible())) await part.locator("summary").click();
    await page.selectOption("#currency", "USD");
    await expect(page.locator("#goldPricePerGram")).toBeVisible();
    await expect(page.locator("#goldPricePerGram")).toHaveValue("");
    await part.getByRole("button", { name: "Save" }).click();
    await expect(part.getByRole("alert")).toHaveText("Enter a gold price");
    await page.fill("#goldPricePerGram", "145.5");
    await page.fill("#silverPricePerGram", "0.88");
    await expect(page.locator("#silverPricePerGram")).toHaveValue("0.88");
    await part.getByRole("button", { name: "Save" }).click();
    await expect(part.getByText("Saved.")).toBeVisible();
  });
});
