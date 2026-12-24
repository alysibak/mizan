import { test, expect } from "@playwright/test";
import { daysAgo, expectNoHorizontalScroll, registerAndSetUp, uniqueEmail, watchConsole } from "./helpers";

// What I own as a register: each line on its own page, a debt added the same
// way as a holding, and the figures brought up to date one screen at a time.
test("What I own: add, change, bring up to date, remove", async ({ page }) => {
  const errors = watchConsole(page);
  page.on("dialog", (d) => d.accept());
  await page.route("**/api/metals?*", (route) =>
    route.fulfill({ json: { currency: "CAD", goldPricePerGram: 120, silverPricePerGram: 1.5, source: "test" } }),
  );
  await registerAndSetUp(page, { email: uniqueEmail("own"), hawlStart: daysAgo(100), amount: "5000" });

  await test.step("the register: the whole, what counts, and a line per holding", async () => {
    await page.goto("/assets");
    const heading = page.getByRole("heading", { level: 1 });
    await expect(heading).toContainText("What you own");
    await expect(heading).toContainText("5,000");
    // Under its kind, with its subtotal; the line says when it was last entered.
    await expect(page.getByRole("heading", { name: "Cash and bank" })).toBeVisible();
    await expect(page.getByRole("link", { name: /^Chequing/ })).toContainText("Updated today");
    await expectNoHorizontalScroll(page);
  });

  await test.step("a debt is added the same way, and taken off what counts", async () => {
    await page.getByRole("link", { name: "Add", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("What is it?");
    await page.getByRole("button", { name: /^A debt you owe/ }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("A debt you owe");
    await page.fill("#liability-new-label", "Credit card");
    await page.fill("#liability-new-amount", "600");
    await page.getByRole("button", { name: "Add it" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Added “Credit card”" })).toBeAttached();
    await expect(page.getByRole("link", { name: /^Credit card/ })).toContainText("−$600");
    await expect(page.locator("p", { hasText: "What counts" })).toContainText("4,400");
  });

  await test.step("a line opens on its own page, to change it", async () => {
    await page.getByRole("link", { name: /^Chequing/ }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Chequing");
    await expect(page.getByText("Money in the bank · Updated today")).toBeVisible();
    await page.fill("input[id$='-amount']", "5200");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: /^Saved$/ })).toBeAttached();
    await expect(page.getByRole("link", { name: /^Chequing/ })).toContainText("5,200");
  });

  await test.step("update your figures: one line a screen, back steps back, then the register", async () => {
    await page.getByRole("link", { name: "Update your figures" }).click();
    await expect(page.getByText("1 of 2")).toBeVisible();
    await expect(page.getByRole("heading", { level: 2 })).toHaveText("Chequing");
    await expect(page.locator("#update-before")).toContainText("$5,200.00");
    // Nothing typed yet: the one button says the figure has not changed.
    await expect(page.getByRole("button", { name: "Same as before" })).toBeVisible();
    await page.getByLabel("Amount today (CAD)").fill("5350.25");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByText("2 of 2")).toBeVisible();
    await expect(page.getByRole("heading", { level: 2 })).toHaveText("Credit card");
    await expectNoHorizontalScroll(page);

    // The back gesture goes to the line before, which shows what was just saved.
    await page.goBack();
    await expect(page.getByText("1 of 2")).toBeVisible();
    await expect(page.locator("#update-before")).toContainText("$5,350.25");
    await page.goForward();
    await expect(page.getByRole("heading", { level: 2 })).toHaveText("Credit card");

    // The same as before: checked today, not changed.
    await page.getByRole("button", { name: "Same as before" }).click();
    await page.waitForURL(/\/assets\?done=updated&n=2/);
    await expect(page.getByRole("status").filter({ hasText: "2 figures up to date" })).toBeAttached();
    // Under it, what changed: the whole and the zakat, before and now.
    const changed = page.locator("dl").filter({ hasText: "What you own" });
    await expect(changed).toContainText("What you own$5,200 → $5,350.25");
    await expect(changed).toContainText("Zakat this year");
    // Read once: a reload says only what the page says.
    await page.reload();
    await expect(page.locator("dl").filter({ hasText: "What you own" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /^Chequing/ })).toContainText("5,350.25");
    await expect(page.getByRole("link", { name: /^Credit card/ })).toContainText("600");
  });

  await test.step("finishing early leaves the rest as it was", async () => {
    await page.goto("/assets/update");
    await page.getByRole("button", { name: "Skip" }).click();
    await expect(page.getByText("2 of 2")).toBeVisible();
    await page.getByRole("button", { name: "Finish" }).click();
    await page.waitForURL((u) => u.pathname === "/assets" && u.search === "");
  });

  await test.step("removing a line asks first, on its own page", async () => {
    await page.getByRole("link", { name: /^Credit card/ }).click();
    await page.getByRole("button", { name: "Remove “Credit card”" }).click();
    await expect(page.getByRole("status").filter({ hasText: /^Removed$/ })).toBeAttached();
    await expect(page.getByRole("link", { name: /^Credit card/ })).toHaveCount(0);
  });

  await test.step("an address that is not one of your lines is not found", async () => {
    const res = await page.request.get("/assets/not-one-of-mine");
    expect(res.status()).toBe(404);
  });

  expect(errors).toEqual([]);
});
