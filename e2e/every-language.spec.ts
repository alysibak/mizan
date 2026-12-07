import { test, expect, type Page } from "@playwright/test";

// Every main page, in every language, on a phone: no sideways scroll, no
// sentence squeezed into a column a word wide, no unfilled placeholder or
// "NaN" on the page, and the home page kept light for slow phones.
const LOCALES = ["", "/ar", "/ur", "/bn", "/id", "/ms", "/tr", "/fr"];
const PAGES = ["/", "/guide", "/calculator", "/who-can-receive", "/what-counts", "/zakat-al-fitr", "/missed-years", "/ask", "/nisab", "/worksheet", "/sources"];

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
