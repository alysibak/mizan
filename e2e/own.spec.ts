import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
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

  await test.step("each change keeps the day's figures; the year's line waits for a second day", async () => {
    const backup = await (await page.request.get("/api/export")).json();
    expect(backup.days).toHaveLength(1);
    expect(backup.days[0]).toMatchObject({ currency: "CAD", own: 5350.25, counted: 5350.25 });
    // With the holding behind the whole, so a later change can say what moved.
    expect(backup.days[0].holdings).toEqual([expect.objectContaining({ label: expect.stringMatching(/^Chequing/), amount: 5350.25 })]);
    await expect(page.getByRole("region", { name: "This zakat year" })).toHaveCount(0);
  });

  await test.step("an address that is not one of your lines is not found", async () => {
    const res = await page.request.get("/assets/not-one-of-mine");
    expect(res.status()).toBe(404);
  });

  expect(errors).toEqual([]);
});

// The days kept draw what you own across the zakat year: the demo's year, from
// what was carried in to today, read by pointer or keyboard, and as a list.
test("What I own draws the zakat year from the days kept", async ({ page }) => {
  const errors = watchConsole(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/login");
  await page.getByRole("button", { name: "Try a demo account" }).click();
  await page.waitForURL("**/dashboard");
  await page.goto("/assets");

  const year = page.getByRole("region", { name: "This zakat year" });
  await expect(year.getByText("+$6,680.52")).toBeVisible();
  const line = year.getByRole("img", { name: /^\$29,840 on .+, \$36,520\.52 today$/ });
  await expect(line).toBeVisible();

  // From the keyboard: today first, then the year's first day.
  await line.focus();
  await expect(line).toContainText("$36,520.52");
  await expect(line).toContainText("Today");
  await page.keyboard.press("Home");
  await expect(line).toContainText("$29,840");
  await page.keyboard.press("ArrowRight");
  await expect(line).toContainText("$31,260");
  await page.keyboard.press("Escape");
  await expect(line).not.toContainText("$31,260");

  // The same as a list, newest first, each with what it changed by.
  await year.getByText("Each change").click();
  const rows = year.locator("ol > li");
  await expect(rows).toHaveCount(7);
  await expect(rows.first()).toContainText("+$1,195.02");
  await expect(rows.first()).toContainText("$36,520.52");
  await expect(rows.nth(4)).toContainText("\u2212$845");
  await expect(rows.last()).toContainText("$29,840");

  // Under each change, what moved the whole, largest first: the person's own
  // changes, and the gold's new price.
  const moved = rows.first().locator("ul > li");
  await expect(moved).toHaveCount(3);
  await expect(moved.nth(0)).toContainText("Chequing + savings");
  await expect(moved.nth(0)).toContainText("+$900");
  await expect(moved.nth(1)).toContainText("Cash on hand");
  await expect(moved.nth(1)).toContainText("+$200");
  await expect(moved.nth(2)).toContainText("Gold coins (20 g, 22k) · new price");
  await expect(moved.nth(2)).toContainText("+$95.02");
  // The loan to a brother, lent from the bank.
  const lent = rows.nth(2).locator("ul > li");
  await expect(lent.nth(0)).toContainText("\u2212$1,285");
  await expect(lent.nth(1)).toContainText("Loan to my brother · added");
  await expect(lent.nth(1)).toContainText("+$800");
  // The year's first day is where it began: nothing before it to have moved.
  await expect(rows.last().locator("ul")).toHaveCount(0);

  const found = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(found.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
  await expectNoHorizontalScroll(page);

  // Each holding's own page has its year: every figure it came to, newest first.
  await page.getByRole("link", { name: /^Chequing \+ savings/ }).click();
  const bank = page.getByRole("region", { name: "This zakat year" }).locator("ol > li");
  await expect(bank).toHaveCount(7);
  await expect(bank.first()).toContainText("+$900");
  await expect(bank.first()).toContainText("$9,500");
  await expect(bank.nth(4)).toContainText("\u2212$345");
  await expect(bank.last()).toContainText("$6,760");
  const holding = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(holding.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
  await expectNoHorizontalScroll(page);
  // Weighed gold, moved by its price.
  await page.goBack();
  await page.getByRole("link", { name: /^Gold coins/ }).click();
  const gold = page.getByRole("region", { name: "This zakat year" }).locator("ol > li");
  await expect(gold).toHaveCount(5);
  await expect(gold.first()).toContainText("new price");
  await expect(gold.first()).toContainText("+$95.02");
  // A line changed only once, when it was added, has no year to show.
  await page.goBack();
  await page.getByRole("link", { name: /^Loan to my brother/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Loan to my brother");
  await expect(page.getByRole("region", { name: "This zakat year" })).toHaveCount(0);
  expect(errors).toEqual([]);
});
