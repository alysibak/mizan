import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { fmt } from "../src/i18n/config";
import en from "../src/i18n/messages/en";
import ur from "../src/i18n/messages/ur";
import { formatMoney } from "../src/lib/money";
import { untilInteractive } from "./helpers";

/** The film's button, in the home page's Start card. */
const FILM = 'main button[aria-haspopup="dialog"]';

/** Each part's line, with the guide's button names in it. */
const lines = (m: typeof en) =>
  m.landing.watch.captions.map((line) => fmt(line, { next: m.guide.next, see: m.guide.seeResult }));

test("the home page plays the guide in thirty seconds, a line for each part, and it can be paused", async ({
  page,
}) => {
  await page.goto("/ur");
  await untilInteractive(page, FILM);
  // The test keeps the time, so thirty seconds pass at once.
  await page.clock.install();
  const w = ur.landing.watch;
  const captions = lines(ur);

  await page.getByRole("button", { name: w.open }).click();
  const player = page.getByRole("dialog", { name: w.title });
  await expect(player).toBeVisible();
  // Opened with the focus inside it, on the way out.
  await expect(player.getByRole("button", { name: w.close })).toBeFocused();
  // The line under the picture says what is happening.
  const line = player.locator("p[aria-live]");
  await expect(line).toHaveText(captions[0]);
  // The picture is the guide's own first question, in Urdu.
  await expect(player.getByText(ur.guide.have.title)).toBeVisible();

  await page.clock.runFor(8000);
  await expect(line).toHaveText(captions[1]);

  // Paused, it stays where it is.
  await player.getByRole("button", { name: w.pause }).click();
  await page.clock.runFor(20000);
  await expect(line).toHaveText(captions[1]);

  await player.getByRole("button", { name: w.play }).click();
  await page.clock.runFor(25000);
  await expect(line).toHaveText(captions[3]);
  // The answer, as the guide shows it: 2.5% of 20,000, in gold on the night panel.
  const money = (n: number) => formatMoney(n, "USD", "ur-PK-u-nu-latn");
  await expect(player.getByText(ur.guide.result.yours)).toBeVisible();
  await expect(player.getByText(money(500), { exact: true })).toBeVisible();
  await expect(player.getByRole("button", { name: w.replay })).toBeVisible();
  // Start now opens the guide as the Start button does, with what to have ready first.
  await expect(player.getByRole("link", { name: w.start })).toHaveAttribute("href", "/ur/guide?start");

  await player.getByRole("button", { name: w.close }).click();
  await expect(player).toBeHidden();
});

test("with less motion, the four parts are still pictures under their lines, and Start now opens the guide", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await untilInteractive(page, FILM);
  const w = en.landing.watch;

  await page.getByRole("button", { name: w.open }).click();
  const player = page.getByRole("dialog", { name: w.title });
  for (const line of lines(en)) await expect(player.getByText(line)).toBeVisible();
  await expect(player.getByRole("button", { name: w.pause })).toHaveCount(0);

  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .include("dialog")
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);

  // Escape closes it, like any other window.
  await page.keyboard.press("Escape");
  await expect(player).toBeHidden();

  await page.getByRole("button", { name: w.open }).click();
  await player.getByRole("link", { name: w.start }).click();
  await expect(page).toHaveURL(/\/guide\?start$/);
  // The same door as the home page's Start: what to have ready, then the first question.
  await expect(page.getByRole("heading", { name: en.guide.ready.title })).toBeVisible();
  await page.getByRole("button", { name: en.guide.ready.go }).click();
  await expect(page.getByText(en.guide.have.title)).toBeVisible();
});
