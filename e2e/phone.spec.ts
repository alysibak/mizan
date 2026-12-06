import { test, expect, type Page } from "@playwright/test";
import { expectNoHorizontalScroll } from "./helpers";

const ANDROID =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Mobile Safari/537.36";
const COMPUTER =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Safari/537.36";

/** What Chrome does once a page can be installed: offers its own install dialog, here accepted. */
async function offerInstall(page: Page) {
  await page.evaluate(() => {
    const offer = new Event("beforeinstallprompt", { cancelable: true });
    Object.assign(offer, {
      prompt: async () => {
        (window as Window & { prompted?: boolean }).prompted = true;
      },
      userChoice: Promise.resolve({ outcome: "accepted" }),
    });
    window.dispatchEvent(offer);
  });
}

test("on an iPhone: Safari's three taps, each with a picture, and Android a tap away", async ({ page }) => {
  await page.goto("/phone");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Put Mizan on your phone");
  await expectNoHorizontalScroll(page);
  await expect(page.getByRole("button", { name: "iPhone", exact: true })).toHaveAttribute("aria-pressed", "true");
  const steps = page.getByRole("main").locator("ol > li");
  await expect(steps).toHaveCount(3);
  await expect(steps.nth(0)).toContainText("Tap the Share button");
  await expect(steps.nth(1)).toContainText("“Add to Home Screen”");
  await expect(steps.locator("svg")).toHaveCount(3);
  await expect(page.getByText(/^Use Safari/)).toBeVisible();

  await page.getByRole("button", { name: "Android", exact: true }).click();
  await expect(steps.nth(0)).toContainText("three dots at the top right");
  await expect(page.getByText(/^Use Chrome/)).toBeVisible();

  // Someone helping: a code for this page, and the page on WhatsApp.
  await expect(page.getByRole("heading", { name: "Helping someone else?" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Send this page on WhatsApp" })).toHaveAttribute(
    "href",
    /^https:\/\/wa\.me\/\?text=.*%2Fphone$/,
  );
});

test.describe("on Android", () => {
  test.use({ userAgent: ANDROID });

  test("Chrome's own install button: one tap, then where to find Mizan", async ({ page }) => {
    await page.goto("/phone");
    await expect(page.getByRole("button", { name: "Android", exact: true })).toHaveAttribute("aria-pressed", "true");
    const install = page.getByRole("button", { name: "Add Mizan to my phone" });
    // The offer can come before the page is listening, as it does in Chrome; it is kept until then.
    await expect(async () => {
      await offerInstall(page);
      await expect(install).toBeVisible({ timeout: 1000 });
    }).toPass();
    await expect(page.getByText("Your phone will ask you once.")).toBeVisible();
    await install.click();
    await expect(page.getByRole("main").getByRole("status")).toHaveText(/Look for Mizan on your home screen/);
    expect(await page.evaluate(() => (window as Window & { prompted?: boolean }).prompted)).toBe(true);
    await expect(page.getByRole("main").getByRole("link", { name: "Work out my zakat" })).toHaveAttribute("href", "/guide");
  });
});

test.describe("on a computer", () => {
  test.use({ userAgent: COMPUTER, isMobile: false, hasTouch: false });

  test("a code opens the page on the phone instead", async ({ page }) => {
    await page.goto("/phone");
    await expect(page.getByText(/^On a computer\? Point your phone’s camera at this code/)).toBeVisible();
    await expect(page.getByRole("img", { name: /\/phone$/ })).toHaveCount(1);
    await expect(page.getByRole("heading", { name: "Helping someone else?" })).toHaveCount(0);
  });
});

test("in Arabic, the steps are in Arabic and the pictures face the other way", async ({ page }) => {
  await page.goto("/ar/phone");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("ضع ميزان على هاتفك");
  await expect(page.getByRole("main").locator("ol > li svg.-scale-x-100")).toHaveCount(3);
  await expectNoHorizontalScroll(page);
});

test("the home page and the guide's answer lead to the phone page", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("main").getByRole("link", { name: /^Put Mizan on your phone/ }).click();
  await page.waitForURL("**/phone");
  await page.goto("/ur");
  await expect(page.getByRole("main").getByRole("link", { name: /^میزان کو اپنے فون پر رکھیں/ })).toHaveAttribute(
    "href",
    "/ur/phone",
  );
});

test("the mosque kit: one part prints on its own, and the slide has a page of its own", async ({ page }) => {
  await page.goto("/mosque-kit");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("A zakat clinic for Ramadan");
  await expectNoHorizontalScroll(page);
  await page.evaluate(() => {
    window.print = () => {
      (window as Window & { printed?: string }).printed = document.documentElement.dataset.printPart ?? "all";
      window.dispatchEvent(new Event("afterprint"));
    };
  });
  await page.getByRole("button", { name: "Print the notes" }).click();
  expect(await page.evaluate(() => (window as Window & { printed?: string }).printed)).toBe("imam");
  expect(await page.evaluate(() => document.documentElement.dataset.printPart)).toBeUndefined();
  await page.getByRole("button", { name: "Print the whole kit" }).click();
  expect(await page.evaluate(() => (window as Window & { printed?: string }).printed)).toBe("all");

  // On paper, only the part chosen.
  await page.evaluate(() => {
    document.documentElement.dataset.printPart = "volunteers";
  });
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("heading", { name: "Five minutes for the imam" })).toBeHidden();
  await expect(page.getByRole("heading", { name: /a guide for volunteers/ })).toBeVisible();
  await page.emulateMedia({ media: "screen" });

  await page.getByRole("link", { name: "Show it full screen" }).click();
  await page.waitForURL("**/mosque-kit/slide");
  await expect(page.getByText("Work out your zakat in five minutes")).toBeVisible();
  await expect(page.getByRole("img", { name: /^Scan to open the guide/ })).toBeVisible();
  await page.getByRole("link", { name: /Back to the mosque kit/ }).click();
  await page.waitForURL("**/mosque-kit");
});
