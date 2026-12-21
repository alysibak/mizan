import { test, expect } from "@playwright/test";
import { DONATE_URL, calcCurrency, expectNoHorizontalScroll } from "./helpers";

// Live price sources are outside the test's control; answer for them.
const PRICES = {
  goldPricePerGram: 30_000,
  silverPricePerGram: 300,
  asOf: "2026-12-01T12:00:00.000Z",
  source: "test prices",
};

test("rupees are reckoned by the tola: 52.5 tola of silver, 7.5 tola of gold", async ({ page }) => {
  await page.route("**/api/metals?*", (route) => route.fulfill({ json: { ...PRICES, currency: "PKR" } }));
  await page.goto("/calculator");
  await calcCurrency(page, "PKR");
  // The choices scholars differ on are folded, already set to the common ones.
  await page.getByText("How zakat is counted").click();
  await expect(page.getByText("Silver · 612.36 g")).toBeVisible();
  await expect(page.getByText("Gold · 87.48 g")).toBeVisible();
  await expect(page.getByText(/nisab is reckoned by the tola: 52\.5 tola of silver/)).toBeVisible();
  // 612.36 g at Rs300: the silver nisab.
  await expect(page.getByText(/183,708/).first()).toBeVisible();

  await calcCurrency(page, "USD");
  await expect(page.getByText("Silver · 595 g")).toBeVisible();
  await expect(page.getByText(/reckoned by the tola/)).toHaveCount(0);
});

test("an RRSP has its own line, counted after the withdrawal tax", async ({ page }) => {
  await page.route("**/api/metals?*", (route) => route.fulfill({ json: { ...PRICES, currency: "CAD" } }));
  await page.goto("/calculator");
  await calcCurrency(page, "CAD");
  await page.getByText("More kinds of wealth").click();
  await page.locator("#calc-account-rrsp").fill("10000");
  await expect(page.locator("#calc-account-rrsp-method")).toHaveValue("accessible");
  // 30% withholding by default: $7,000 of $10,000 counted.
  await expect(page.getByText("RRSP or RRIF (REER, FERR)").last()).toBeVisible();
  await expect(page.getByText(/70% of \$10,000/)).toBeVisible();

  await page.locator("#calc-account-rrsp-cost").fill("20");
  await expect(page.getByText(/80% of \$10,000/)).toBeVisible();
  // Its "Count it as" list once pushed the page sideways on a phone.
  await expectNoHorizontalScroll(page);
  await page.getByText("Where scholars differ, and sources").click();
  await expect(page.getByText(/lifemoney\.ca/)).toBeVisible();
});

test("the strength of the evidence is not shown until a scholar has checked it", async ({ page }) => {
  await page.goto("/what-counts");
  await expect(page.getByText(/How strong each hadith is will be shown once a scholar has checked/)).toBeVisible();
  await expect(page.getByText("Strong", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Maybe", { exact: true })).toHaveCount(0);
});

test("in Malay, the salary answer gives zakat on income as Malaysia collects it, and both views", async ({ page }) => {
  await page.goto("/ms/what-counts");
  const salary = page.locator("details", { hasText: "Gaji anda" }).first();
  await expect(salary.locator(":scope > summary")).toContainText("Ulama berbeza pendapat");
  await salary.locator(":scope > summary").click();
  await expect(salary.getByText(/zakat pendapatan diwajibkan oleh fatwa di beberapa negeri/)).toBeVisible();
});

test("the independence page and the mosque kit are there, and no app is claimed until one is set", async ({ page }) => {
  await page.goto("/independence");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Independent, and staying that way");
  await page.goto("/mosque-kit");
  await expect(page.getByRole("heading", { name: "Five minutes for the imam" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /a guide for volunteers/ })).toBeVisible();
  const links = await page.request.get("/.well-known/assetlinks.json");
  expect(links.status()).toBe(404);
  // With somewhere to give (DONATE_URL), the page for gifts leads there.
  await page.goto("/donate");
  await expect(page.getByRole("link", { name: "Give as sadaqah jariyah" })).toHaveAttribute("href", DONATE_URL);
});
