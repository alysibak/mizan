import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { agePrices, calcCurrency, daysAgo, registerAndSetUp, registerWithNothing, uniqueEmail } from "./helpers";

// WCAG 2.1 A and AA rules, light and dark, on the pages people land on and
// the pages they use most.
async function violations(page: Page, label: string): Promise<string[]> {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  return results.violations.map(
    (v) =>
      `${label} :: ${v.id} (${v.impact}) ${v.nodes
        .map((n) => n.target.join(" "))
        .slice(0, 3)
        .join(" | ")}`,
  );
}

for (const scheme of ["light", "dark"] as const) {
  test.describe(`${scheme} mode`, () => {
    // Entrance animations fade text in; axe would measure it half-faded.
    test.use({ colorScheme: scheme, contextOptions: { reducedMotion: "reduce" } });
    // Many pages per test; each is loaded and audited in turn.
    test.describe.configure({ timeout: 240_000 });

    test("public pages meet WCAG AA", async ({ page }) => {
      await page.route("**/api/metals?*", (route) =>
        route.fulfill({
          json: { currency: "USD", goldPricePerGram: 100, silverPricePerGram: 1.2, source: "test" },
        }),
      );
      const found: string[] = [];
      for (const path of [
        "/",
        "/calculator",
        "/bn/guide",
        "/ur/guide",
        "/guide",
        "/ar/guide",
        "/who-can-receive",
        "/fasts",
        "/debts",
        "/ur/zakat-al-fitr",
        "/what-counts",
        "/missed-years",
        "/ar/missed-years",
        "/ask",
        "/ur/ask",
        "/worksheet",
        "/ar/worksheet",
        "/ar/sources",
        "/poster",
        "/phone",
        "/ar/phone",
        "/mosque-kit",
        "/mosque-kit/slide",
        "/nisab",
        "/nisab/usd",
        "/ar",
        "/ar/calculator",
        "/ur/calculator",
        "/fr/nisab/eur",
        "/ramadan",
        "/farm",
        "/bn/farm",
        "/family",
        "/ar/family",
        "/quiz",
        "/ar/quiz",
        "/sadaqah",
        "/shop",
        "/ur/shop",
        "/give",
        "/ar/donate",
        "/fr/independence",
        "/interest",
        "/my",
        "/zakat-al-fitr",
        "/guides",
        "/guides/zakat-on-pensions",
        "/login",
        "/register",
        "/privacy",
        "/method",
        "/report",
        "/ur/report",
        "/neighbours",
        "/neighbours/for-mosques",
        "/neighbours/mine",
      ]) {
        await page.goto(path);
        await page.waitForLoadState("load");
        await page.waitForTimeout(250); // let hydration settle
        found.push(...(await violations(page, path)));
      }
      expect(found).toEqual([]);
    });

    test("My zakat in use meets WCAG AA", async ({ page }) => {
      await page.route("**/api/metals?*", (route) =>
        route.fulfill({ json: { currency: "USD", goldPricePerGram: 100, silverPricePerGram: 1.2, source: "test" } }),
      );
      await page.goto("/my");
      await page.evaluate(() => {
        localStorage.setItem("mizan-visitor-currency", "USD");
        localStorage.setItem(
          "mizan-calculator-v1",
          JSON.stringify({
            v: 1, currency: "USD", decimal: ".", goldPrice: "", silverPrice: "", pricesAsOf: null,
            amounts: { cash: "20000" }, byWeight: {}, grams: {}, purity: {}, portions: {}, debts: "",
            standard: "silver", basis: "lunar", jewelleryCounted: false, given: "100", weightUnit: null,
          }),
        );
        localStorage.setItem(
          "mizan-my-v1",
          JSON.stringify({
            zakatDay: { month: 9, day: 1 },
            payments: [{ id: "a", day: "2026-10-01", amount: 100, to: "My brother" }],
            history: [{ hijriYear: 1447, currency: "USD", due: 400, given: 400, closed: "2026-02-20" }],
          }),
        );
        localStorage.setItem("mizan-interest-v1", JSON.stringify({ balance: "1000", interest: "20", given: false }));
      });
      await page.reload();
      await expect(page.getByRole("region", { name: "Your record" })).toBeVisible();
      // The monthly plan, the code for a new phone, and the code form.
      await page.getByRole("button", { name: "Move to a new phone" }).click();
      await expect(page.getByText("Works once")).toBeVisible();
      await page.getByRole("button", { name: "I have a code" }).click();
      expect(await violations(page, "/my in use")).toEqual([]);

      // Already on /my, where only the "#…" part changes: as when scanned with it open.
      await page.goto("/my#move=K7P4QX2M");
      await expect(page.getByRole("region", { name: "From your old phone" })).toBeVisible();
      expect(await violations(page, "/my arriving with a code")).toEqual([]);
    });

    test("the menu meets WCAG AA", async ({ page }) => {
      const found: string[] = [];
      for (const path of ["/", "/ur"]) {
        await page.goto(path);
        await page.locator("header button[aria-haspopup=dialog]").click();
        await expect(page.getByRole("dialog")).toBeVisible();
        found.push(...(await violations(page, `${path} menu`)));
      }
      expect(found).toEqual([]);
    });

    test("the signed-in app meets WCAG AA", async ({ page }) => {
      await registerAndSetUp(page, {
        email: uniqueEmail(`a11y-${scheme}`),
        hawlStart: daysAgo(100),
        amount: "5000",
      });
      const found: string[] = [];
      for (const path of [
        "/dashboard",
        "/assets",
        "/assets/new",
        "/assets/new?kind=bank",
        "/assets/new?kind=debt",
        "/assets/update",
        "/assets/import",
        "/year",
        "/giving",
        "/giving/new",
        "/zakat",
        "/statement",
        "/settings",
        "/tools/reckoning-night",
        "/tools/forgotten",
        "/tools/envelopes",
        "/tools/forgive",
        "/privacy",
        "/method",
        "/partner",
      ]) {
        await page.goto(path);
        await page.waitForLoadState("load");
        await page.waitForTimeout(250); // let hydration settle
        found.push(...(await violations(page, path)));
      }
      // A line of What I own, on its own page.
      await page.goto("/assets");
      await page.getByRole("link", { name: /^Chequing/ }).click();
      await page.waitForURL(/\/assets\/[^/]+$/);
      await page.waitForTimeout(250);
      found.push(...(await violations(page, "/assets/[id]")));
      // Give with a gift noted, and the gift on its own page.
      const gift = await page.evaluate(async () => {
        const res = await fetch("/api/giving", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ amount: 50, type: "zakat", date: "2026-01-15", recipient: "Food bank" }),
        });
        return ((await res.json()) as { id: string }).id;
      });
      await page.goto("/giving");
      await page.waitForTimeout(250);
      found.push(...(await violations(page, "/giving with a gift")));
      await page.goto(`/giving/${gift}`);
      await page.waitForTimeout(250);
      found.push(...(await violations(page, "/giving/[id]")));
      expect(found).toEqual([]);
    });

    test("Home with nothing added, then with old prices, meets WCAG AA", async ({ page }) => {
      await page.route("**/api/metals?*", (route) =>
        route.fulfill({ json: { currency: "CAD", goldPricePerGram: 100, silverPricePerGram: 1.2, source: "test" } }),
      );
      const email = uniqueEmail(`a11y-empty-${scheme}`);
      await registerWithNothing(page, email);
      await agePrices(email, 55);
      await page.goto("/calculator");
      await calcCurrency(page, "CAD");
      await page.fill("#calc-cash", "2000");

      await page.goto("/dashboard");
      const card = page.getByRole("region", { name: "You worked these out on this phone" });
      await expect(card).toBeVisible();
      const found = await violations(page, "/dashboard with nothing added");
      await card.getByRole("button", { name: "Add them to my account" }).click();
      await expect(page.getByRole("region", { name: "Update gold and silver prices" })).toBeVisible();
      // Adding refreshes the page in place; its title is swapped in a moment after the rest.
      await page.waitForLoadState("networkidle");
      await expect(page).toHaveTitle(/Mizan/);
      found.push(...(await violations(page, "/dashboard with old prices")));
      expect(found).toEqual([]);
    });
  });
}
