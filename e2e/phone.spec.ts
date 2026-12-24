import { test, expect, type Page } from "@playwright/test";
import { expectNoHorizontalScroll } from "./helpers";

// What each browser says about itself (navigator.userAgent).
const SAFARI =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Mobile/15E148 Safari/604.1";
const OLD_SAFARI =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";
const ANDROID =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36";
const INSTAGRAM =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 412.0.0.35.87 (iPhone15,3; iOS 18_6; en_GB; en-GB; scale=3.00; 1290x2796; 830216544)";
const COMPUTER =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";

/** The steps on screen: one browser's at a time. */
const shownGuide = (page: Page) => page.getByRole("main").locator("section[data-guide]:visible");
const shownSteps = (page: Page) => shownGuide(page).locator("ol:visible > li");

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

test.describe("Safari on an iPhone", () => {
  test.use({ userAgent: SAFARI });

  test("opens on Safari's steps from the first paint, each with a picture of the real page", async ({ page }) => {
    // Before the page's own scripts arrive (here, never), Safari's steps already show.
    await page.route("**/_next/static/**", (route) =>
      route.request().resourceType() === "script" ? route.abort() : route.continue(),
    );
    await page.goto("/phone");
    await expect(page.locator("html")).toHaveAttribute("data-phone-guide", "safari");
    await expect(shownGuide(page)).toHaveCount(1);
    await expect(shownGuide(page).getByRole("heading", { level: 2 })).toHaveText("Safari on iPhone");
    await page.unroute("**/_next/static/**");

    await page.goto("/phone");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Put Mizan on your phone");
    await expectNoHorizontalScroll(page);
    await expect(page.getByRole("button", { name: "Safari on iPhone", exact: true })).toHaveAttribute("aria-pressed", "true");
    const steps = shownSteps(page);
    await expect(steps).toHaveCount(4);
    await expect(steps.nth(0)).toContainText("Tap ••• at the bottom right");
    await expect(steps.nth(1)).toContainText("Tap “Share”.");
    await expect(steps.nth(2)).toContainText("“Add to Home Screen”");
    await expect(steps.nth(3)).toContainText("Tap “Add” at the top right.");
    // A real screenshot behind drawn menus, whose words are text, and this site's own address.
    // (The last step is Safari's own screen, with no page behind it.)
    await expect(steps.locator("img")).toHaveCount(3);
    await expect(steps.locator("img").first()).toHaveAttribute("src", "/phone/home-en.webp");
    await expect(steps.nth(1).locator('div[aria-hidden="true"]')).toContainText("Share");
    await expect(steps.nth(2).locator('div[aria-hidden="true"]')).toContainText("Add to Home Screen");
    await expect(steps.nth(0).locator('div[aria-hidden="true"]')).toContainText(new URL(page.url()).host);
    await expect(page.getByRole("main")).not.toContainText("mizan.org");
    await expect(page.getByText(/^Can’t find Share\?/)).toBeVisible();

    // Someone helping: a code for this page, and the page on WhatsApp.
    await expect(page.getByRole("heading", { name: "Helping someone else?" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Send this page on WhatsApp" })).toHaveAttribute(
      "href",
      /^https:\/\/wa\.me\/\?text=.*%2Fphone$/,
    );
  });

  test("another browser is a tap away", async ({ page }) => {
    await page.goto("/phone");
    const safari = page.getByRole("button", { name: "Safari on iPhone", exact: true });
    const samsung = page.getByRole("button", { name: "Samsung Internet", exact: true });
    await expect(safari).toHaveAttribute("aria-pressed", "true");

    await samsung.click();
    await expect(samsung).toHaveAttribute("aria-pressed", "true");
    await expect(safari).toHaveAttribute("aria-pressed", "false");
    await expect(shownGuide(page)).toHaveCount(1);
    await expect(shownGuide(page).getByRole("heading", { level: 2 })).toHaveText("Samsung Internet");
    await expect(shownSteps(page)).toHaveCount(4);
    await expect(shownSteps(page).nth(1)).toContainText("“Add page to”");

    await page.getByRole("button", { name: "Edge on Android", exact: true }).click();
    await expect(shownSteps(page).nth(1)).toContainText("“Add to phone”");

    // Firefox and a computer: the steps in words alone.
    await page.getByRole("button", { name: "Firefox on Android", exact: true }).click();
    await expect(shownGuide(page).getByRole("heading", { level: 2 })).toHaveText("Firefox on Android");
    await expect(shownSteps(page)).toHaveCount(3);
    await expect(shownSteps(page).locator("img")).toHaveCount(0);
    await page.getByRole("button", { name: "On a computer", exact: true }).click();
    await expect(shownSteps(page).first()).toContainText("Chrome or Edge");
    await expectNoHorizontalScroll(page);
  });
});

test.describe("an older iPhone", () => {
  test.use({ userAgent: OLD_SAFARI });

  test("has Share in the bar at the foot, so one step fewer", async ({ page }) => {
    await page.goto("/phone");
    await expect(page.locator("html")).toHaveAttribute("data-phone-safari", "bar");
    await expect(shownSteps(page)).toHaveCount(3);
    await expect(shownSteps(page).first()).toContainText("Tap the Share button at the bottom of the screen");
  });
});

test.describe("Chrome on Android", () => {
  test.use({ userAgent: ANDROID });

  test("opens on Chrome's steps, and Chrome's own install button takes one tap", async ({ page }) => {
    await page.goto("/phone");
    await expect(page.getByRole("button", { name: "Chrome on Android", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(shownGuide(page).getByRole("heading", { level: 2 })).toHaveText("Chrome on Android");
    const steps = shownSteps(page);
    await expect(steps).toHaveCount(3);
    await expect(steps.nth(0)).toContainText("three dots (⋮) at the top right");
    // The menu's newer name, and the older one people may still see.
    await expect(steps.nth(1)).toContainText("“Install and create shortcut”");
    await expect(steps.nth(1)).toContainText("“Add to Home screen”");
    await expect(steps.nth(1).locator('div[aria-hidden="true"]')).toContainText("Install and create shortcut");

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
    await expect(shownGuide(page)).toHaveCount(0);
  });
});

test.describe("inside Instagram", () => {
  test.use({ userAgent: INSTAGRAM });

  test("says to open the page in the phone's own browser first", async ({ page }) => {
    await page.goto("/phone");
    await expect(page.locator("html")).toHaveAttribute("data-phone-inapp", "");
    const note = page.getByText(/^Opened inside WhatsApp, Instagram or Facebook\?/);
    await expect(note).toBeVisible();
    await expect(note).toContainText("“Open in browser”");
    // Then the steps for the phone's own browser.
    await expect(shownGuide(page).getByRole("heading", { level: 2 })).toHaveText("Safari on iPhone");
  });
});

test.describe("on a computer", () => {
  test.use({ userAgent: COMPUTER, isMobile: false, hasTouch: false });

  test("a code opens the page on the phone instead", async ({ page }) => {
    await page.goto("/phone");
    await expect(page.getByText(/^On a computer\? Point your phone’s camera at this code/)).toBeVisible();
    await expect(page.getByRole("img", { name: /\/phone$/ })).toHaveCount(1);
    await expect(page.getByRole("heading", { name: "Helping someone else?" })).toHaveCount(0);
    await expect(page.getByText(/^Opened inside WhatsApp/)).toBeHidden();
    await expect(shownGuide(page).getByRole("heading", { level: 2 })).toHaveText("On a computer");
  });
});

test.describe("in other languages", () => {
  test.use({ userAgent: SAFARI });

  test("Arabic: the steps and the menus in Arabic, laid out right to left", async ({ page }) => {
    await page.goto("/ar/phone");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("ضع ميزان على هاتفك");
    await expect(shownGuide(page).getByRole("heading", { level: 2 })).toHaveText("سفاري على آيفون");
    const steps = shownSteps(page);
    await expect(steps).toHaveCount(4);
    await expect(steps.nth(1)).toContainText("«مشاركة»");
    await expect(steps.nth(1).locator('div[aria-hidden="true"] [dir="rtl"]')).toContainText("مشاركة");
    await expect(steps.locator("img").first()).toHaveAttribute("src", "/phone/home-ar.webp");
    await expect(page.getByRole("button", { name: "كروم على أندرويد", exact: true })).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test("Urdu: the steps in Urdu, the phone's own words in English, as Urdu speakers' phones mostly are", async ({ page }) => {
    await page.goto("/ur/phone");
    const steps = shownSteps(page);
    await expect(steps.nth(2)).toContainText("“Add to Home Screen” پر ٹیپ کریں");
    await expect(steps.nth(2).locator('div[aria-hidden="true"] [dir="ltr"]').first()).toContainText("Add to Home Screen");
    await expectNoHorizontalScroll(page);
  });
});

test("the home page and the guide's answer lead to the phone page", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("main").getByRole("link", { name: /^Put Mizan on your phone/ }).click();
  await page.waitForURL("**/phone");
  // Arriving from another page, the right steps still show.
  await expect(shownGuide(page)).toHaveCount(1);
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

  // A phone keeps what is typed on it, so volunteers are told to clear the one on the table.
  await expect(page.getByText(/tap “Not you\? Start again”/)).toBeVisible();

  await page.getByRole("link", { name: "Show it full screen" }).click();
  await page.waitForURL("**/mosque-kit/slide");
  await expect(page.getByText("Work out your zakat in five minutes")).toBeVisible();
  await expect(page.getByText("what you type stays on your phone")).toBeVisible();
  await expect(page.getByRole("img", { name: /^Scan to open the guide/ })).toBeVisible();
  await page.getByRole("link", { name: /Back to the mosque kit/ }).click();
  await page.waitForURL("**/mosque-kit");
});
