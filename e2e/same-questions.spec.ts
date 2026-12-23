import { test, expect, type Locator } from "@playwright/test";
import { calcCurrency, daysAgo, registerOnly, setPrices, uniqueEmail, untilInteractive } from "./helpers";

// One way to ask: "What do you have?" with the same tiles in the guide, in
// account setup and in What I own; the zakat day with the same two tiles in
// the guide's answer and in setup; the currency said once in the calculator.

const PRICES = { goldPricePerGram: 120, silverPricePerGram: 1.5, source: "test" };

/** The guide's tiles, in its order (src/lib/have-kinds.ts). */
const KINDS = [
  "Cash in hand",
  "Money in the bank",
  "Gold you keep as savings",
  "Gold jewellery you wear",
  "Silver you keep as savings",
  "Something else: shares, a business, money owed to you",
  "A shop",
  "Crops or farm animals",
  "Zakat for others in my family",
  "Interest from a bank",
  "Years I did not pay",
];

async function tileNames(list: Locator): Promise<string[]> {
  return (await list.locator("button[aria-pressed]").allInnerTexts()).map((t) => t.trim());
}

test("the guide, setup and What I own ask what you have with the same tiles", async ({ page }) => {
  await page.route("**/api/metals?*", (route) => route.fulfill({ json: PRICES }));

  await page.goto("/guide");
  await expect(page.getByRole("heading", { name: "What do you have?" })).toBeVisible();
  const guide = page.locator("ul", { has: page.getByRole("button", { name: "Cash in hand" }) });
  expect(await tileNames(guide)).toEqual(KINDS);

  await test.step("setup: the zakat day as the guide's answer asks it", async () => {
    await registerOnly(page, uniqueEmail("same"));
    await page.click("#change-currency");
    await page.selectOption("#currency", "CAD");
    await setPrices(page, "120", "1.5");
    const days = page.getByRole("group", { name: "Choose your zakat day" });
    const today = days.getByRole("button", { name: /^Today/ });
    const ramadan = days.getByRole("button", { name: /^1 Ramadan.*next on/ });
    // Most people keep 1 Ramadan, so it starts picked.
    await expect(ramadan).toHaveAttribute("aria-pressed", "true");
    await expect(today).toHaveAttribute("aria-pressed", "false");
    const lastRamadan = await page.locator("#hawl").inputValue();
    expect(lastRamadan).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    await today.click();
    await expect(today).toHaveAttribute("aria-pressed", "true");
    await expect(ramadan).toHaveAttribute("aria-pressed", "false");
    await expect(page.locator("#hawl")).not.toHaveValue(lastRamadan);
    // Any other day is typed under "Or another day".
    await expect(page.locator("#hawl")).toBeHidden();
    await page.click("#hawl-other");
    await page.fill("#hawl", daysAgo(100));
    await expect(today).toHaveAttribute("aria-pressed", "false");
    await expect(ramadan).toHaveAttribute("aria-pressed", "false");
    await expect(page.getByText(/Zakat is due a year later, around/)).toBeVisible();
    await page.click("button:has-text('Continue')");
  });

  await test.step("setup: the same tiles, one picked", async () => {
    await expect(page.getByRole("heading", { name: "What do you have?" })).toBeVisible();
    const tiles = page.getByRole("list", { name: "What it is" });
    expect(await tileNames(tiles)).toEqual(KINDS);
    await expect(tiles.getByRole("button", { name: "Money in the bank" })).toHaveAttribute("aria-pressed", "true");

    // Crops are counted at harvest, not as a holding: the farm page instead.
    await tiles.getByRole("button", { name: "Crops or farm animals" }).click();
    await expect(page.getByRole("link", { name: /Your harvest and animals, counted on their own/ })).toHaveAttribute(
      "href",
      "/farm",
    );
    await expect(page.locator("#aamount")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Add and finish" })).toHaveCount(0);

    // Something else: the rarer kinds, from a list.
    await tiles.getByRole("button", { name: /^Something else/ }).click();
    await expect(page.locator("#akind")).toHaveValue("receivables");
    await page.selectOption("#akind", "crypto");
    // How much is the next screen, named by the kind chosen.
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByRole("heading", { name: "Cryptocurrency" })).toBeVisible();
    await expect(page.locator("#alabel")).toHaveAttribute("placeholder", "Cryptocurrency");
    await page.fill("#aamount", "300");
    await page.click("text=Add and finish");
    await page.waitForURL(/\/dashboard/);
  });

  await test.step("What I own: the same tiles again", async () => {
    await page.goto("/assets");
    await expect(page.getByRole("link", { name: /^Cryptocurrency/ })).toContainText("300");
    await page.getByRole("link", { name: "Add", exact: true }).click();
    const tiles = page.getByRole("group", { name: "What is it?" });
    await expect(tiles).toBeVisible();
    expect(await tileNames(tiles)).toEqual(KINDS);
    // Nothing is chosen for you: each tile is a step on.
    await expect(tiles.getByRole("button", { name: "Cash in hand" })).toHaveAttribute("aria-pressed", "false");

    // A shop's goods are a holding, and its page works out the whole shop.
    await tiles.getByRole("button", { name: "A shop" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("A shop");
    await expect(page.getByRole("link", { name: /Your shop: stock, the till, and money owed to you/ })).toHaveAttribute(
      "href",
      "/shop",
    );
    await page.fill("#asset-new-label", "Stock on the shelves");
    await page.fill("#asset-new-amount", "2000");
    await page.click("button:has-text('Add it')");
    await expect(page.getByRole("link", { name: /^Stock on the shelves/ })).toBeVisible();
    // Under the business heading, which says the kind.
    await expect(page.getByRole("heading", { name: "Business" })).toBeVisible();

    // Years not paid are worked out on their own page, not added here.
    await page.getByRole("link", { name: "Add", exact: true }).click();
    await expect(tiles).toBeVisible();
    await tiles.getByRole("button", { name: "Years I did not pay" }).click();
    await expect(page.getByRole("link", { name: /Catch up on the years you did not pay/ })).toHaveAttribute(
      "href",
      "/missed-years",
    );
    await expect(page.locator("#asset-new-amount")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Add it" })).toHaveCount(0);

    // The way back to the tiles goes back a step, with the last one chosen marked.
    await page.getByRole("button", { name: "What is it?" }).click();
    await expect(tiles.getByRole("button", { name: "Years I did not pay" })).toHaveAttribute("aria-pressed", "true");
  });
});

test("the calculator says its currency once, with Change beside it, as the guide does", async ({ page }) => {
  await page.route("**/api/metals?*", (route) => route.fulfill({ json: PRICES }));
  await page.goto("/calculator");
  await untilInteractive(page, "#calc-change-currency");
  await expect(page.getByText(/^Amounts in [A-Z]{3}/)).toBeVisible();
  // Not a question of its own: the list opens only on "Change".
  await expect(page.locator("#calc-currency")).toBeHidden();
  await expect(page.getByText("Your currency", { exact: true })).toBeHidden();
  await calcCurrency(page, "CAD");
  await expect(page.getByText(/^Amounts in CAD/)).toBeVisible();
  await expect(page.locator("#calc-currency")).toBeHidden();
  // The steps that are left are what you own, then what you owe.
  await expect(page.getByText("Step 1", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "What you own" })).toBeVisible();
  await expect(page.getByText("Step 3", { exact: true })).toHaveCount(0);
});
