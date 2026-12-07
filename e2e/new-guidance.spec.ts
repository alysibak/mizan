import { test, expect } from "@playwright/test";

const PRICES = { currency: "USD", goldPricePerGram: 100, silverPricePerGram: 1.2, asOf: "2026-12-01T12:00:00.000Z", source: "test prices" };

test("the new guides answer the questions people ask", async ({ page }) => {
  for (const [path, title] of [
    ["/guides/zakat-for-women", "Mahr, wedding gold and jewellery"],
    ["/guides/first-zakat", "Your first zakat, as a new Muslim"],
    ["/guides/irregular-income", "When your income goes up and down"],
    ["/guides/zakat-for-students", "Zakat for students"],
    ["/guides/zakat-to-family-abroad", "Family abroad, and savings back home"],
  ]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  }
  await page.goto("/guides/zakat-on-gold");
  await expect(page.getByText("916 or 22K: 91.6% gold, common in South Asia and the Gulf")).toBeVisible();
});

test("money kept in another currency counts, at today's rate", async ({ page }) => {
  await page.route("**/api/metals?*", (route) => route.fulfill({ json: PRICES }));
  await page.route("**/api/fx?*", (route) => route.fulfill({ json: { from: "PKR", to: "USD", rate: 0.0036 } }));
  await page.goto("/calculator");
  await page.getByText("More kinds of wealth").click();
  await page.getByRole("button", { name: "Add money in another currency" }).click();
  await expect(page.locator("#foreign-0-rate")).toHaveValue("0.0036");
  await page.locator("#foreign-0-amount").fill("1000000");
  await expect(page.getByText("≈ US$3,600").or(page.getByText("≈ $3,600"))).toBeVisible();
});

test("My zakat compares with last year and offers the Islamic year for a calendar", async ({ page }) => {
  await page.route("**/api/metals?*", (route) => route.fulfill({ json: PRICES }));
  await page.addInitScript(() => {
    localStorage.setItem(
      "mizan-my-v1",
      JSON.stringify({
        zakatDay: { month: 9, day: 1 },
        payments: [],
        history: [{ hijriYear: 1447, currency: "USD", due: 200, given: 200, closed: "2026-02-20" }],
      }),
    );
    localStorage.setItem(
      "mizan-calculator-v1",
      JSON.stringify({ v: 1, currency: "USD", decimal: ".", goldPrice: "100", silverPrice: "1.2", standard: "silver", basis: "lunar", amounts: { cash: "10000" } }),
    );
  });
  await page.goto("/my");
  await expect(page.getByText(/Last year \(1447 AH\): \S+200\. \S+50 more this year/)).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: /Add the Islamic year to my calendar/ }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("islamic-year.ics");
  const body = await (await file.createReadStream()).toArray();
  const text = Buffer.concat(body).toString("utf8");
  expect(text).toContain("SUMMARY:Eid al-Fitr");
  expect(text).toContain("SUMMARY:Day of Arafah");
  expect(text).toContain("SUMMARY:Zakat day");
});
