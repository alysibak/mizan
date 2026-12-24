import { test, expect, type Page } from "@playwright/test";
import {
  PASSWORD,
  asNewVisitor,
  calcCurrency,
  daysAgo,
  registerAndSetUp,
  setPrices,
  uniqueEmail,
  untilInteractive,
} from "./helpers";
import frAccount from "../src/i18n/app/fr";
import idAccount from "../src/i18n/app/id";
import idWords from "../src/i18n/messages/id";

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

test("a Bengali page counts amounts typed in Bengali digits", async ({ page }) => {
  await metalPrices(page, { BDT: { gold: 15_000, silver: 180 } });
  await page.addInitScript(() => localStorage.setItem("mizan-visitor-currency", "BDT"));
  await page.goto("/bn/calculator");
  await expect(page.locator("#calc-silver-price")).toHaveValue("180");
  await page.locator("#calc-cash").fill("৫,০০,০০০");
  await expect(page.locator("#result")).toContainText("12,500");
});

// Half of Indonesia's phones are set to English: the page's language says how
// its reader writes "five hundred thousand", whatever the phone's does.
test.describe("on an Indonesian or Turkish page in an English browser", () => {
  /** Someone who counts in this currency. */
  const inCurrency = (page: Page, code: string) =>
    page.addInitScript((c) => localStorage.setItem("mizan-visitor-currency", c), code);

  test("the calculator reads thousands the Turkish way, and an English page the same figures", async ({ page }) => {
    await metalPrices(page, { TRY: { gold: 6100, silver: 78.525 } });
    await inCurrency(page, "TRY");
    await page.goto("/tr/calculator");
    await expect(page.locator("#calc-silver-price")).toHaveValue("78,525");
    await page.locator("#calc-bank").fill("500.000");
    await expect(page.locator("#result")).toContainText("12.500");

    // In English the same money is written the English way, and typed so.
    await page.goto("/calculator");
    await expect(page.locator("#calc-bank")).toHaveValue("500000");
    await expect(page.locator("#calc-silver-price")).toHaveValue("78.525");
    await expect(page.locator("#result")).toContainText("12,500");
    await page.locator("#calc-cash").fill("100,000");
    await expect(page.locator("#result")).toContainText("15,000");
  });

  test("bank interest, money lent, fidya, and zakat al-Fitr are counted in full", async ({ page }) => {
    await inCurrency(page, "IDR");
    await page.goto("/id/interest");
    await untilInteractive(page, "#interest-balance");
    await page.locator("#interest-balance").fill("20.000.000");
    await page.locator("#interest-paid").fill("500.000");
    await expect(page.getByRole("checkbox")).toBeVisible();
    await expect(page.locator("main")).toContainText(/Rp\s500\.000/);
    await expect(page.locator("main")).toContainText(/Rp\s19\.500\.000/);

    const w = idWords.debtsPage.helper;
    await page.goto("/id/debts");
    await untilInteractive(page, "#debts-add ~ div button");
    await page.getByRole("button", { name: w.owesMe }).click();
    await page.fill("#debt-amount", "500.000");
    await page.getByRole("button", { name: w.add }).click();
    const note = page.getByRole("listitem").filter({ hasText: w.owesYou.nobody });
    await expect(note).toContainText(/Rp\s500\.000/);
    await note.getByRole("button", { name: w.someBack }).click();
    await note.getByLabel(w.howMuchBack).fill("125.000");
    await note.getByRole("button", { name: w.save }).click();
    await expect(note).toContainText(/Rp\s375\.000/);

    await page.goto("/id/fasts");
    await untilInteractive(page, "#why-title ~ div button");
    await page.getByRole("button", { name: idWords.fastsPage.reasons.old.label }).click();
    await page.fill("#fasts-per-day", "25.000");
    await page.fill("#fasts-fidya-days", "3");
    await expect(page.locator("main")).toContainText(/Rp\s75\.000/);

    await page.goto("/id/zakat-al-fitr");
    await untilInteractive(page, "#perPerson");
    await page.fill("#people", "4");
    await page.fill("#perPerson", "45.000");
    await expect(page.locator("main")).toContainText(/Rp\s180\.000/);

    // My zakat, in English, asks for the same money.
    await page.goto("/my");
    await expect(page.locator("main")).toContainText(/IDR\s500,000|Rp\s500,000/);
    await expect(page.locator("main")).toContainText(/IDR\s75,000|Rp\s75,000/);
    await expect(page.locator("main")).toContainText(/IDR\s180,000|Rp\s180,000/);
  });

  test("missed years typed in English are the same years in French", async ({ page }) => {
    await inCurrency(page, "USD");
    await page.goto("/missed-years");
    await untilInteractive(page, "#missed-years");
    await page.fill("#missed-years", "2");
    await page.fill("#missed-same", "8,500");
    await expect(page.locator("main")).toContainText("$425");
    await page.goto("/fr/missed-years");
    await expect(page.locator("#missed-same")).toHaveValue("8500");
    await expect(page.locator("main")).toContainText(/425\s\$/);
    // The home page says what is left of them.
    await page.goto("/fr");
    await expect(page.locator("main")).toContainText(/425\s\$/);
  });
});

// The account's own forms go by the language it is read in, too.
test.describe("in an account", () => {
  test("every box takes amounts typed the Indonesian way, in an English browser", async ({ page }) => {
    const w = idAccount;
    const saved = async (path: string) => (await page.request.get(path)).json();
    await metalPrices(page, { IDR: { gold: 2_100_000, silver: 26_500 } });
    await page.addInitScript(() => localStorage.setItem("mizan-visitor-currency", "IDR"));
    await asNewVisitor(page);
    await page.goto("/id");
    await expect
      .poll(async () => (await page.context().cookies()).find((c) => c.name === "mizan-lang")?.value)
      .toBe("id");
    await page.goto("/register");
    await page.fill("#name", "Budi");
    await page.fill("#email", uniqueEmail("rupiah"));
    await page.fill("#password", PASSWORD);
    await page.click("button[type=submit]");
    await page.waitForURL("**/begin");

    // Setup: the prices, and the first holding.
    await setPrices(page, "2.150.000", "27.000");
    await page.getByRole("button", { name: w.common.continue }).click();
    await expect(page.getByRole("list", { name: w.begin.whatItIs })).toBeVisible();
    await page.getByRole("button", { name: w.common.continue }).click();
    await page.fill("#aamount", "20.000.000");
    await page.getByRole("button", { name: w.begin.addFinish }).click();
    await page.waitForURL(/\/dashboard/);
    await expect(page.locator("main")).toContainText(/Rp\s500\.000/);
    expect(await saved("/api/settings")).toMatchObject({ goldPricePerGram: 2_150_000, silverPricePerGram: 27_000 });

    // What I own: added by hand, and opened again to change.
    await page.goto("/assets/new?kind=bank");
    await untilInteractive(page, "#asset-new-label");
    await page.fill("#asset-new-label", "Dompet");
    await page.fill("#asset-new-amount", "-500.000");
    await page.getByRole("button", { name: w.assets.addIt }).click();
    await expect(page.locator("form").getByRole("alert")).toHaveText(w.errors["Amount cannot be negative"]);
    await page.fill("#asset-new-amount", "1.500.000");
    await page.getByRole("button", { name: w.assets.addIt }).click();
    const wallet = page.getByRole("link", { name: /^Dompet/ });
    await expect(wallet).toContainText(/Rp\s1\.500\.000/);
    await wallet.click();
    const amount = page.locator("input[id^='asset-'][id$='-amount']");
    await expect(amount).toHaveValue("1500000");
    await amount.fill("1.750.000");
    await page.getByRole("button", { name: w.common.save, exact: true }).click();
    await expect(wallet).toContainText(/Rp\s1\.750\.000/);

    // What I owe.
    await page.goto("/assets/new?kind=debt");
    await untilInteractive(page, "#liability-new-label");
    await page.fill("#liability-new-label", "Cicilan");
    await page.fill("#liability-new-amount", "500.000");
    await page.getByRole("button", { name: w.assets.addIt }).click();
    await expect(page.getByRole("link", { name: /^Cicilan/ })).toContainText(/Rp\s500\.000/);

    // The same figures brought up to date, one a screen: the wallet, the
    // bank as it was, and the debt.
    await page.goto("/assets/update");
    const name = page.locator("#update-name");
    const figure = page.locator("input[id^='update-']");
    await expect(name).toHaveText("Dompet");
    await untilInteractive(page, "input[id^='update-']");
    await figure.fill("2.250.000");
    await page.getByRole("button", { name: w.common.save, exact: true }).click();
    await expect(name).not.toHaveText("Dompet");
    await page.getByRole("button", { name: w.assets.update.skip }).click();
    await expect(name).toHaveText("Cicilan");
    await figure.fill("400.000");
    await page.getByRole("button", { name: w.common.save, exact: true }).click();
    await page.waitForURL(/\/assets\?done=updated&n=2/);
    await expect(wallet).toContainText(/Rp\s2\.250\.000/);
    await expect(page.getByRole("link", { name: /^Cicilan/ })).toContainText(/Rp\s400\.000/);

    // Rows from a spreadsheet.
    await page.goto("/assets/import");
    const sheet = page.getByRole("textbox", { name: w.importSheet.pasteLabel });
    await untilInteractive(page, "textarea");
    await sheet.fill("Tabungan haji\t750.000");
    await page.getByRole("button", { name: w.importSheet.preview }).click();
    await expect(page.getByRole("cell", { name: /Rp\s750\.000/ })).toBeVisible();

    // Zakat given.
    await page.goto("/giving/new");
    await untilInteractive(page, "#amount");
    await page.fill("#amount", "250.000");
    await page.getByRole("button", { name: w.give.save }).click();
    await page.waitForURL(/\/giving\?done=noted/);
    expect((await saved("/api/giving"))[0]).toMatchObject({ amount: 250_000 });

    // The amount to give out, as the year is closed.
    await page.goto("/tools/envelopes");
    await untilInteractive(page, "#total");
    await page.fill("#total", "300.000");
    await expect(page.locator("a[href^='/giving?']")).toHaveAttribute("href", "/giving?type=zakat&amount=300000.00");

    // Part of a debt let go, and never more than all of it.
    await page.request.post("/api/assets", {
      data: { category: "receivables", label: "Pinjaman Sari", amount: 900_000, zakatablePortion: 1 },
    });
    await page.goto("/tools/forgive");
    await untilInteractive(page, "#amount");
    await expect(page.locator("#amount")).toHaveValue("900000");
    await page.fill("#amount", "9.000.000");
    await page.getByRole("button", { name: w.closeYear.forgive.button }).click();
    await expect(page.locator("main").getByRole("alert")).toHaveText(w.errors["That amount is too large"]);
    await page.fill("#amount", "300.000");
    await page.getByRole("button", { name: w.closeYear.forgive.button }).click();
    await expect(page.getByText(w.closeYear.forgive.done)).toBeVisible();
    const owed = ((await saved("/api/assets")) as { label: string; amount: number }[]).find(
      (a) => a.label === "Pinjaman Sari",
    );
    expect(owed?.amount).toBe(600_000);

    // Prices, in Settings.
    await page.goto("/settings#metal-prices");
    await untilInteractive(page, "#goldPricePerGram");
    await page.fill("#goldPricePerGram", "2.200.000");
    await page.fill("#silverPricePerGram", "27.500");
    await page.getByRole("button", { name: w.settings.prices.save }).click();
    await expect(page.locator("#metal-prices").getByText(w.settings.saved)).toBeVisible();
    expect(await saved("/api/settings")).toMatchObject({ goldPricePerGram: 2_200_000, silverPricePerGram: 27_500 });
  });

  test("weights, rates and shares take a decimal comma on a French page", async ({ page }) => {
    const w = frAccount.assets;
    await registerAndSetUp(page, { email: uniqueEmail("virgule"), hawlStart: daysAgo(30), amount: "3000" });
    await page.request.post("/api/settings/language", { data: { locale: "fr" } });

    // 10.5 g of 22 carat gold at 120 a gram.
    await page.goto("/assets/new?kind=gold");
    await untilInteractive(page, "#asset-new-label");
    await page.fill("#asset-new-label", "Pièces");
    await page.getByRole("checkbox", { name: w.byWeight.gold }).check();
    await page.fill("#asset-new-grams", "10,5");
    await page.fill("#asset-new-purity", "0,916");
    await page.getByRole("button", { name: w.addIt }).click();
    await expect(page.getByRole("link", { name: /^Pièces/ })).toContainText(/1\s154,16/);

    // A thousand dollars at 1.3725, two fifths of it counted.
    await page.goto("/assets/new?category=stocks_longterm");
    await untilInteractive(page, "#asset-new-label");
    await page.fill("#asset-new-label", "Actions");
    await page.getByRole("checkbox", { name: w.foreign }).check();
    await page.fill("#asset-new-famount", "1 000,50");
    await page.fill("#asset-new-rate", "1,3725");
    await page.fill("#asset-new-portion", "0,4");
    await page.getByRole("button", { name: w.addIt }).click();
    const stocks = page.getByRole("link", { name: /^Actions/ });
    await expect(stocks).toContainText(/1\s373,19/);
    await expect(stocks).toContainText("549,28");
  });

  test.describe("read in English in a German browser", () => {
    test.use({ locale: "de-DE" });

    test("a figure is typed and shown the German way", async ({ page }) => {
      await registerAndSetUp(page, { email: uniqueEmail("komma"), hawlStart: daysAgo(30), amount: "3.000,50" });
      await page.goto("/assets");
      const line = page.getByRole("link", { name: /^Chequing/ });
      await expect(line).toContainText("3,000.50");
      await line.click();
      await expect(page.locator("input[id$='-amount']")).toHaveValue("3000,5");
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
    // The link opens its part of the page once it is read.
    await expect(page.locator("#currency")).toBeVisible();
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
    await expect(page.locator("#currency")).toBeVisible();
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
