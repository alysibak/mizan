import { test, expect, type Page } from "@playwright/test";

// Every main page, in every language, on a phone: no sideways scroll, no
// sentence squeezed into a column a word wide, no unfilled placeholder or
// "NaN" on the page, and the home page kept light for slow phones.
const LOCALES = ["", "/ar", "/ur", "/bn", "/id", "/ms", "/tr", "/fr"];
const PAGES = ["/", "/guide", "/calculator", "/who-can-receive", "/what-counts", "/zakat-al-fitr", "/missed-years", "/ask", "/nisab", "/worksheet", "/sources", "/my", "/give", "/ramadan", "/fasts", "/sadaqah", "/interest", "/shop", "/family", "/quiz", "/farm", "/debts", "/independence", "/donate"];

const PRICES = { currency: "USD", goldPricePerGram: 100, silverPricePerGram: 1.2, asOf: "2026-12-01T12:00:00.000Z", source: "test prices" };

async function layoutProblems(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const problems: string[] = [];
    const root = document.documentElement;
    if (root.scrollWidth > root.clientWidth + 1) problems.push(`scrolls sideways (${root.scrollWidth}px)`);
    // Picture tiles are narrow by design; what breaks is a sentence squeezed
    // until it runs a word or so to a line. Count the lines the text itself
    // wraps onto, not the box around it.
    const walker = document.createTreeWalker(document.querySelector("main") ?? document.body, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const text = node.textContent?.trim() ?? "";
      if (text.length < 30) continue;
      range.selectNodeContents(node);
      const tops = new Set([...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top)));
      const words = text.split(/\s+/).length;
      if (tops.size >= 4 && words / tops.size < 1.6) {
        problems.push(`a word or so to a line (${tops.size} lines): "${text.slice(0, 40)}"`);
      }
    }
    const words = document.body.innerText;
    const placeholder = words.match(/\{[a-zA-Z]+\}/);
    if (placeholder) problems.push(`unfilled placeholder ${placeholder[0]}`);
    if (/\bNaN\b|\bundefined\b/.test(words)) problems.push("shows NaN or undefined");
    return problems;
  });
}

for (const locale of LOCALES) {
  test(`every main page reads well in ${locale || "/en"}`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.route("**/api/metals?*", (route) => route.fulfill({ json: PRICES }));
    const found: string[] = [];
    for (const path of PAGES) {
      const url = locale + (path === "/" && locale ? "" : path);
      await page.goto(url || "/");
      await page.waitForLoadState("load");
      for (const p of await layoutProblems(page)) found.push(`${url || "/"}: ${p}`);
    }
    expect(found).toEqual([]);
  });
}

// Many phones are 360 wide. Once this phone keeps something, "My zakat"
// joins the top bar, and the row must still fit in every language; on a
// phone it takes the place of "Sign in", which is then in the Menu.
test("the top bar fits a small phone in every language, before and after something is kept", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 360, height: 740 });
  await page.route("**/api/metals?*", (route) => route.fulfill({ json: PRICES }));
  const found: string[] = [];
  for (const kept of [false, true]) {
    if (kept) {
      await page.evaluate(() => localStorage.setItem("mizan-my-v1", JSON.stringify({ zakatDay: { month: 9, day: 1 } })));
    }
    for (const locale of LOCALES) {
      await page.goto(locale || "/");
      const header = page.getByRole("banner");
      const chip = header.locator('a[href$="/my"]').filter({ visible: true });
      if (kept) await expect(chip).toBeVisible();
      else await expect(header.locator('a[href="/login"]').filter({ visible: true })).toBeVisible();
      const outside = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const out = [...document.querySelectorAll("header a, header summary, header button")]
          .map((e) => ({ e, r: e.getBoundingClientRect() }))
          .filter(({ r }) => r.width > 0 && (r.right > vw + 0.5 || r.left < -0.5))
          .map(({ e }) => (e.textContent ?? "").trim());
        if (document.documentElement.scrollWidth > vw + 1) out.push(`page ${document.documentElement.scrollWidth}px wide`);
        return out;
      });
      for (const o of outside) found.push(`${locale || "/en"}${kept ? ", kept" : ""}: ${o}`);
    }
  }
  expect(found).toEqual([]);

  // "Sign in" is a tap away in the Menu.
  await page.goto("/");
  await expect(page.getByRole("banner").getByRole("link", { name: "Sign in" })).toBeHidden();
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("dialog", { name: "Menu" }).getByRole("link", { name: "Sign in" }).click();
  await page.waitForURL("**/login");
});

// Someone who sets their phone's text as large as it goes, with sums as long
// as rupiah ones: a sum goes under its name rather than off the side.
test("long sums stay on a small phone's screen with the text at double size", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 360, height: 740 });
  await page.route("**/api/metals?*", (route) => route.fulfill({ json: { ...PRICES, currency: "IDR", goldPricePerGram: 2_150_000, silverPricePerGram: 27_000 } }));
  await page.addInitScript(() =>
    document.addEventListener("DOMContentLoaded", () => {
      document.documentElement.style.fontSize = "200%";
    }),
  );
  await page.goto("/privacy");
  await page.evaluate(() => {
    const kept = { v: 1, currency: "IDR", decimal: ".", goldPrice: "2150000", silverPrice: "27000", pricesAsOf: new Date().toISOString(), standard: "silver", basis: "lunar", amounts: { bank: "512500000" }, debts: "62500000" };
    localStorage.setItem("mizan-calculator-v1", JSON.stringify(kept));
    const payments = [{ id: "a", day: new Date().toISOString().slice(0, 10), amount: 5_000_000, to: "Masjid al-Noor" }];
    localStorage.setItem("mizan-my-v1", JSON.stringify({ zakatDay: { month: 9, day: 1 }, payments }));
    localStorage.setItem("mizan-visitor-currency", "IDR");
  });
  const found: string[] = [];
  for (const locale of LOCALES) {
    for (const path of ["/my", "/calculator", "/guide?answer", "/no-such-page"]) {
      await page.goto(locale + path);
      await page.waitForLoadState("load");
      // The sum has arrived, however the language groups its digits (1,12,50,000 in Bengali).
      if (path !== "/no-such-page") {
        await expect.poll(async () => (await page.locator("main").innerText()).replace(/\D/g, "")).toContain("11250000");
      }
      // How it was worked out, a line for each thing: open, as someone checking would have it.
      await page.locator("main details").evaluateAll((all) => all.forEach((d) => ((d as HTMLDetailsElement).open = true)));
      const outside = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const out = [...document.querySelectorAll("header *, main *")]
          .filter((e) => e.matches("svg") || (e.children.length === 0 && !e.closest("svg")))
          .filter((e) => !e.closest(".sr-only, [class*=absolute]"))
          .filter((e) => {
            const r = e.getBoundingClientRect();
            return r.width > 1 && (r.right > vw + 1 || r.left < -1);
          })
          .map((e) => (e.matches("svg") ? `the picture in "${(e.closest("a, button, li")?.textContent ?? "").trim().slice(0, 40)}"` : `"${(e.textContent ?? "").trim().slice(0, 40)}"`));
        if (document.documentElement.scrollWidth > vw + 1) out.push(`page ${document.documentElement.scrollWidth}px wide`);
        return out;
      });
      for (const o of outside) found.push(`${locale + path}: ${o}`);
    }
  }
  expect(found).toEqual([]);
});

test("the home page stays light for slow phones", async ({ page }) => {
  let script = 0;
  page.on("response", async (res) => {
    if (res.request().resourceType() !== "script") return;
    try {
      script += (await res.body()).length;
    } catch {
      /* a script that did not finish loading */
    }
  });
  await page.route("**/api/metals?*", (route) => route.fulfill({ json: PRICES }));
  await page.goto("/");
  await page.waitForLoadState("load");
  await page.waitForTimeout(3000);
  // About 755 KB (before compression) in December 2026, mostly the framework
  // and other pages fetched ahead. The budget stops it growing unnoticed.
  expect(script / 1024).toBeLessThan(830);
});
