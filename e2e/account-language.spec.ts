import { test, expect, type Page } from "@playwright/test";
import ur from "../src/i18n/app/ur";
import urPages from "../src/i18n/messages/ur";
import fr from "../src/i18n/app/fr";
import ar from "../src/i18n/app/ar";
import en from "../src/i18n/app/en";
import { fmt } from "../src/i18n/config";
import {
  PASSWORD,
  asNewVisitor,
  expectNoHorizontalScroll,
  setPrices,
  uniqueEmail,
  untilInteractive,
  watchConsole,
} from "./helpers";

/** A line made from a template, whatever the figures in it. */
function lineOf(template: string): RegExp {
  const parts = template.split(/\{\w+\}/).map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return new RegExp(parts.join(".+"));
}

/** Opens one part of Settings, unless it is open already. */
async function openPart(page: Page, id: string) {
  const open = await page.locator(`#${id} details`).evaluate((d) => (d as HTMLDetailsElement).open);
  if (!open) await page.locator(`#${id} summary`).click();
}

/** The language this device last read Mizan in, once the page has noted it. */
async function lastRead(page: Page, locale: string) {
  await expect
    .poll(async () => (await page.context().cookies()).find((c) => c.name === "mizan-lang")?.value)
    .toBe(locale);
}

test("an account opened from an Urdu page is in Urdu, and Settings changes it everywhere", async ({
  page,
}) => {
  const errors = watchConsole(page);
  const email = uniqueEmail("urdu");
  await asNewVisitor(page);
  // Today's prices, as the free source would give them.
  await page.route("**/api/metals?*", (route) =>
    route.fulfill({
      json: {
        currency: "CAD",
        goldPricePerGram: 120,
        silverPricePerGram: 1.5,
        asOf: "2026-12-01T12:00:00.000Z",
        source: "test prices",
      },
    }),
  );

  // Read Mizan in Urdu, then make an account.
  await page.goto("/ur");
  await lastRead(page, "ur");
  await page.goto("/register");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(ur.register.title);
  await page.fill("#name", "Amina Test");
  await page.fill("#email", email);
  await page.fill("#password", PASSWORD);
  await page.click("button[type=submit]");
  await page.waitForURL("**/begin");

  // Setup, in Urdu.
  await expect(page.locator("html")).toHaveAttribute("lang", "ur");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Amina");
  await page.click("#change-currency");
  await page.selectOption("#currency", "CAD");
  await setPrices(page, "120", "1.5");
  await page.getByRole("button", { name: ur.common.continue }).click();
  await page.getByRole("button", { name: ur.begin.skip }).click();
  await page.waitForURL(/\/dashboard/);

  // Home is in Urdu, right to left: the first thing to do, and the rest of
  // Mizan as the pages that read in Urdu.
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(ur.home.nothingYet);
  await expect(page.getByRole("link", { name: ur.home.addOwn }).first()).toBeVisible();
  // The zakat day setup chose, as an Islamic date in Urdu, with its reminder.
  await expect(page.getByRole("heading", { name: ur.home.dayTitle })).toBeVisible();
  await expect(page.getByText(new RegExp(`(${ur.hijriMonths.join("|")}) \\d{4} ھ`))).toBeVisible();
  await expect(page.getByRole("button", { name: ur.home.remind })).toBeVisible();
  await expect(page.getByRole("link", { name: ur.home.more.fitr })).toHaveAttribute("href", "/ur/zakat-al-fitr");
  await expect(page.getByRole("link", { name: ur.home.more.debts })).toHaveAttribute("href", "/ur/debts");
  await expect(page.locator(".in-english")).toHaveCount(0);
  await expectNoHorizontalScroll(page);

  // What I own is in Urdu too: a bank balance added on the guide's tiles,
  // shown in the register by its kind and when it was entered, opened on its
  // own page, and taken out again after a question in Urdu.
  await page.getByRole("link", { name: ur.nav.assets }).first().click();
  await page.waitForURL(/\/assets/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(ur.assets.title);
  // In the page itself: Home's heading said the same words, and the route
  // announcer may still be saying them.
  await expect(page.getByRole("main").getByText(ur.home.nothingYet)).toBeVisible();
  await page.getByRole("link", { name: ur.home.addOwn }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(ur.assets.whatIsIt);
  // The tiles are the guide's, in the guide's words.
  await page.getByRole("button", { name: urPages.calc.fields.bank.label }).click();
  await page.fill("#asset-new-label", "میری بچت");
  await page.fill("#asset-new-amount", "5000");
  await page.getByRole("button", { name: ur.assets.addIt }).click();
  await expect(page.getByRole("status").filter({ hasText: fmt(ur.assets.done.added, { label: "میری بچت" }) })).toBeAttached();
  const row = page.getByRole("link", { name: /میری بچت/ });
  await expect(page.getByRole("heading", { name: ur.home.own.cash })).toBeVisible();
  const today = new Intl.RelativeTimeFormat("ur-PK-u-nu-latn", { numeric: "auto" }).format(0, "day");
  await expect(row).toContainText(fmt(ur.assets.updated, { when: today }));
  await expect(page.getByText(ur.home.balance.counts)).toBeVisible();
  await expect(page.locator(".in-english")).toHaveCount(0);
  await expectNoHorizontalScroll(page);
  await row.click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("میری بچت");
  let asked = "";
  page.once("dialog", (dialog) => {
    asked = dialog.message();
    void dialog.accept();
  });
  await page.getByRole("button", { name: fmt(ur.assets.remove, { label: "میری بچت" }) }).click();
  await expect(page.getByRole("status").filter({ hasText: ur.assets.done.removed })).toBeAttached();
  await expect(page.getByText(ur.home.nothingYet)).toBeVisible();
  expect(asked).toBe(fmt(ur.assets.removeAsset, { label: "میری بچت" }));

  // Bringing in a spreadsheet is in Urdu too, its problems told line by line;
  // the rows themselves stay left to right.
  await page.getByRole("link", { name: ur.importSheet.title }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(ur.importSheet.title);
  const sheet = page.getByRole("textbox", { name: ur.importSheet.pasteLabel });
  await expect(sheet).toHaveAttribute("dir", "ltr");
  await sheet.fill("میری بچت,5000\nسونا,بہت");
  await page.getByRole("button", { name: ur.importSheet.preview }).click();
  await expect(page.getByText(fmt(ur.importSheet.problems.noAmount, { line: "2", label: "سونا" }))).toBeVisible();
  await expect(page.getByRole("columnheader", { name: ur.importSheet.name })).toBeVisible();
  await expect(page.getByRole("button", { name: fmt(ur.importSheet.bringIn.one, { count: "1" }) })).toBeEnabled();
  await expect(page.locator(".in-english")).toHaveCount(0);
  await expectNoHorizontalScroll(page);

  // How the zakat is worked out, in Urdu: with nothing added, the first step.
  await page.goto("/zakat");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(ur.zakat.title);
  await expect(page.getByRole("link", { name: ur.zakat.emptyButton })).toHaveAttribute("href", "/assets/new");
  await expect(page.locator('a[href="/settings#how-counted"]')).toHaveText(ur.nav.settings);
  await expect(page.locator(".in-english")).toHaveCount(0);

  // This year, in Urdu: nothing due yet, the zakat day, the madhhabs'
  // difference on dropping below the minimum, and a copy of the year kept
  // under a name in Urdu, opened, and deleted after a question in Urdu.
  await page.goto("/year");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(ur.home.hero.thisYear);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(ur.home.hero.nothingDue);
  await expect(page.getByRole("heading", { name: ur.home.dayTitle })).toBeVisible();
  await expect(page.getByRole("link", { name: ur.year.changeIt, exact: true })).toHaveAttribute("href", "/settings#zakat-day");
  await page.getByRole("button", { name: ur.year.restart.question }).click();
  await expect(page.getByText(ur.year.restart.body)).toBeVisible();
  await expect(page.locator(".in-english")).toHaveCount(0);
  await expectNoHorizontalScroll(page);
  await page.getByRole("button", { name: ur.year.keepCopy }).click();
  await expect(page.getByRole("textbox", { name: ur.year.nameCopy })).toHaveValue(lineOf(ur.year.copyName.hawl));
  await page.fill("#letter", "اگلے سال سونا بھی گنیں");
  await page.getByRole("button", { name: ur.year.keepTheCopy }).click();
  await page.waitForURL(/\/year\/snapshots\//);
  await expect(page.getByText(ur.copy.eyebrow)).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(lineOf(ur.year.copyName.hawl));
  await expect(page.getByText("اگلے سال سونا بھی گنیں")).toBeVisible();
  await expect(page.getByRole("button", { name: ur.copy.print })).toBeVisible();
  await expect(page.locator(".in-english")).toHaveCount(0);
  await expectNoHorizontalScroll(page);
  page.once("dialog", (dialog) => {
    asked = dialog.message();
    void dialog.accept();
  });
  await page.getByRole("button", { name: ur.copy.delete }).click();
  await page.waitForURL(/\/year$/);
  expect(asked).toBe(ur.copy.deleteConfirm);
  await expect(page.getByRole("heading", { name: ur.year.kept })).toHaveCount(0);

  // Give, in Urdu: a gift noted for one of the eight groups on its own page,
  // shown in the list in Urdu, and taken out again on its own page after a
  // question in Urdu.
  await page.getByRole("link", { name: ur.nav.give }).first().click();
  await page.waitForURL(/\/giving/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(ur.give.toGive);
  await expect(page.getByRole("heading", { level: 2, name: ur.give.title })).toBeVisible();
  await expect(page.getByText(ur.give.empty)).toBeVisible();
  await page.getByRole("link", { name: ur.home.hero.note }).click();
  await page.waitForURL(/\/giving\/new$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(ur.home.hero.note);
  await untilInteractive(page, "#amount");
  await page.fill("#amount", "250");
  await page.getByText(ur.give.more).click();
  await page.fill("#recipient", "محلے کی مسجد");
  await page.selectOption("#asnaf", "miskin");
  await page.getByRole("button", { name: ur.give.save }).click();
  await page.waitForURL(/\/giving\?done=noted/);
  await expect(page.getByRole("status").filter({ hasText: lineOf(ur.give.done.noted) })).toBeAttached();
  const gift = page.getByRole("link", { name: /محلے کی مسجد/ });
  await expect(gift).toContainText(ur.give.groups.miskin);
  await expect(page.locator(".in-english")).toHaveCount(0);
  await expectNoHorizontalScroll(page);
  await gift.click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("محلے کی مسجد");
  page.once("dialog", (dialog) => {
    asked = dialog.message();
    void dialog.accept();
  });
  await page.getByRole("button", { name: ur.give.remove }).click();
  await page.waitForURL(/\/giving\?done=removed/);
  await expect(page.getByText(ur.give.empty)).toBeVisible();
  expect(asked).toMatch(lineOf(ur.give.removeConfirm));

  // Settings, in Urdu, sign-in and security too.
  await page.goto("/settings");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(ur.settings.title);
  await expect(page.locator(".in-english")).toHaveCount(0);
  await openPart(page, "account");
  const account = page.locator("#account");
  await expect(account.getByText(lineOf(ur.security.signedInAs))).toBeVisible();
  await expect(account.getByRole("heading", { name: ur.security.password.change })).toBeVisible();
  await expect(account.getByRole("heading", { name: ur.security.devices.title })).toBeVisible();
  await expect(account.getByRole("heading", { name: ur.security.remove.title })).toBeVisible();
  await account.getByRole("button", { name: ur.security.remove.open }).click();
  await expect(account.getByText(ur.security.remove.warning)).toBeVisible();
  await account.getByRole("button", { name: ur.security.remove.keep }).click();
  await openPart(page, "metal-prices");
  await page.getByRole("button", { name: fmt(ur.settings.prices.getToday, { currency: "CAD" }) }).click();
  await expect(page.getByText(lineOf(ur.settings.prices.suggested))).toBeVisible();
  await expect(page.locator("#goldPricePerGram")).toHaveValue("120");
  await openPart(page, "how-counted");
  await page.selectOption("#madhhab", "hanafi");
  await expect(page.getByText(ur.settings.counted.jewellery.hanafi)).toBeVisible();
  await page.getByRole("button", { name: ur.settings.counted.save }).click();
  await expect(page.getByText(ur.settings.saved)).toBeVisible();
  await expect(page.locator("#how-counted summary")).toContainText(ur.settings.counted.madhhabs.hanafi);
  await expectNoHorizontalScroll(page);

  // The language, found by its own name, changed with one tap.
  await page.locator("#language summary").click();
  await page.getByRole("button", { name: "Français" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(fr.settings.title);
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");

  // Saved with the account: a device that has never read Mizan in French
  // signs in to French.
  await page.context().clearCookies();
  await page.goto("/login");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.login.title);
  await page.fill("#email", email);
  await page.fill("#password", PASSWORD);
  await page.click("button[type=submit]");
  await page.waitForURL(/\/dashboard/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(fr.home.nothingYet);
  await expect(page.getByRole("link", { name: fr.nav.assets }).first()).toBeVisible();

  // The statement and the steps that close the year read in French too.
  await page.goto("/statement");
  await expect(page.getByText(fr.statement.eyebrow, { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: fr.statement.counts })).toBeVisible();
  await expect(page.getByText(fr.statement.nothing)).toBeVisible();
  await expect(page.locator(".in-english")).toHaveCount(0);
  await page.goto("/tools/reckoning-night");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(fr.closeYear.title);
  await page.getByRole("link", { name: fr.closeYear.start }).click();
  await page.waitForURL(/\/tools\/forgotten/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(fr.closeYear.steps.forgotten);
  await expect(page.getByText(fr.closeYear.forgotten.prompts.wedding_gold.label)).toBeVisible();
  await expect(page.locator(".in-english")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("the server's refusals come back in the page's language", async ({ page }) => {
  await asNewVisitor(page);
  await page.goto("/ur");
  await lastRead(page, "ur");
  await page.goto("/login");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(ur.login.title);
  await page.fill("#email", uniqueEmail("nobody"));
  await page.fill("#password", "not-the-password");
  await page.click("button[type=submit]");
  await expect(page.getByText(ur.errors["Email or password is incorrect"])).toBeVisible();
});

test("signing in follows the language last read, and can be changed there", async ({ page }) => {
  await asNewVisitor(page);
  // An English page that exists in every language means English was chosen…
  await page.goto("/ur");
  await lastRead(page, "ur");
  await page.goto("/calculator");
  await lastRead(page, "en");
  await page.goto("/login");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.login.title);

  // …an English-only page does not.
  await page.goto("/ur");
  await lastRead(page, "ur");
  await page.goto("/guides");
  await untilInteractive(page, "header summary");
  await page.goto("/login");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(ur.login.title);

  // Someone who cannot read Urdu finds English by its own name.
  await page.locator("summary", { hasText: "اردو" }).click();
  await page.getByRole("button", { name: "English" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.login.title);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("html")).not.toHaveAttribute("dir", "rtl");
});

test("the statement, closing the year and sign-in settings read in Arabic, right to left", async ({ page }) => {
  const errors = watchConsole(page);
  await asNewVisitor(page);
  await page.route("**/api/metals?*", (route) =>
    route.fulfill({
      json: { currency: "SAR", goldPricePerGram: 320, silverPricePerGram: 3.75, asOf: "2026-12-01T12:00:00.000Z", source: "test prices" },
    }),
  );
  await page.goto("/ar");
  await lastRead(page, "ar");
  await page.goto("/register");
  await page.fill("#name", "Test Arabic");
  await page.fill("#email", uniqueEmail("arabic"));
  await page.fill("#password", PASSWORD);
  await page.click("button[type=submit]");
  await page.waitForURL("**/begin");
  await page.click("#change-currency");
  await page.selectOption("#currency", "SAR");
  await setPrices(page, "320", "3.75");
  await page.getByRole("button", { name: ar.common.continue }).click();
  await page.getByRole("button", { name: ar.begin.skip }).click();
  await page.waitForURL(/\/dashboard/);
  await expect(page.getByRole("link", { name: ar.home.more.debts })).toHaveAttribute("href", "/ar/debts");

  // Something owned, so the statement has a line to show.
  await page.goto("/assets/new");
  await page.getByRole("button", { name: ar.assets.categories.bank }).click();
  await page.fill("#asset-new-label", "حسابي في البنك");
  await page.fill("#asset-new-amount", "50000");
  await page.getByRole("button", { name: ar.assets.addIt }).click();
  await expect(page.getByRole("link", { name: /حسابي في البنك/ })).toBeVisible();

  // The statement: every heading in Arabic, right to left, figures in its rows.
  await page.goto("/statement");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByText(ar.statement.eyebrow, { exact: true })).toBeVisible();
  await expect(page.getByText(lineOf(ar.statement.preparedFor))).toBeVisible();
  await expect(page.getByRole("heading", { name: ar.statement.howCounted })).toBeVisible();
  await expect(page.getByRole("heading", { name: ar.statement.counts })).toBeVisible();
  await expect(page.getByRole("row", { name: /حسابي في البنك/ })).toContainText("50,000");
  await expect(page.getByRole("button", { name: ar.copy.print })).toBeVisible();
  await expect(page.locator(".in-english")).toHaveCount(0);
  await expectNoHorizontalScroll(page);

  // Closing the year, step by step.
  await page.goto("/tools/reckoning-night");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(ar.closeYear.title);
  await expect(page.getByRole("link", { name: ar.closeYear.start })).toHaveAttribute("href", "/tools/forgotten");
  await expect(page.locator(".in-english")).toHaveCount(0);
  await expectNoHorizontalScroll(page);
  await page.goto("/tools/forgotten");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(ar.closeYear.steps.forgotten);
  await expect(page.getByText(ar.closeYear.forgotten.prompts.gift_cards.label)).toBeVisible();
  await expect(page.getByRole("link", { name: fmt(ar.closeYear.next, { step: ar.closeYear.steps.envelopes }) })).toHaveAttribute(
    "href",
    "/tools/envelopes",
  );
  await expectNoHorizontalScroll(page);
  await page.goto("/tools/envelopes");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(ar.closeYear.steps.envelopes);
  await expect(page.getByRole("link", { name: ar.closeYear.envelopes.seeWho })).toHaveAttribute("href", "/ar/who-can-receive");
  await expectNoHorizontalScroll(page);
  await page.goto("/tools/forgive");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(ar.closeYear.forgive.title);
  await expect(page.getByText(ar.closeYear.forgive.nothing)).toBeVisible();
  await expect(page.locator(".in-english")).toHaveCount(0);

  // Sign-in and security, in Arabic.
  await page.goto("/settings");
  await openPart(page, "account");
  const account = page.locator("#account");
  await expect(account.getByRole("heading", { name: ar.security.twoStep.title })).toBeVisible();
  await expect(account.getByRole("heading", { name: ar.security.recovery.title })).toBeVisible();
  await expect(account.getByRole("button", { name: ar.security.devices.button })).toBeVisible();
  await expect(page.locator(".in-english")).toHaveCount(0);
  await expectNoHorizontalScroll(page);
  expect(errors).toEqual([]);
});
