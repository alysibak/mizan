import { randomUUID } from "crypto";
import fs from "fs";
import path from "path";
import { createClient } from "@libsql/client";
import { expect, type Page } from "@playwright/test";

// Email is on in the test server, written to this file instead of sent (see
// src/lib/email.ts); reminders run when called with this secret.
export const OUTBOX = path.join(__dirname, "..", "e2e-outbox.jsonl");
export const CRON_SECRET = "e2e-cron-secret";
/** Phone reminders are on in the test server too, written to this file instead of sent. */
export const PUSH_OUTBOX = path.join(__dirname, "..", "e2e-push.jsonl");
/** The accounts that see the admin pages. */
export const ADMIN = "admin@mizan.test";
export const ADMIN_TWO = "admin2@mizan.test";
/** Somewhere to give, so the page for gifts (/donate) and its links are there. */
export const DONATE_URL = "https://give.mizan.test/";

export interface SentEmail {
  to: string;
  subject: string;
  text: string;
}

/** Everything "sent" to this address so far, oldest first. */
export function emailsTo(address: string): SentEmail[] {
  let raw = "";
  try {
    raw = fs.readFileSync(OUTBOX, "utf8");
  } catch {
    return [];
  }
  return raw
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as SentEmail)
    .filter((m) => m.to === address);
}

/** The first link in the newest email to `address` with this subject. */
export function linkInEmail(address: string, subject: string): string | null {
  const mail = emailsTo(address).filter((m) => m.subject === subject).at(-1);
  return mail?.text.match(/https?:\/\/\S+/)?.[0] ?? null;
}

export const PASSWORD = "correct-horse-battery";

export function daysAgo(n: number): string {
  return new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);
}

export function uniqueEmail(tag: string): string {
  return `${tag}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
}

/**
 * Give this browser its own client address. Sign-ups are limited per network
 * (five an hour), and the suite opens more accounts than that; behind a real
 * proxy each visitor arrives with their own address in the same way.
 */
export async function asNewVisitor(page: Page) {
  const octet = () => Math.floor(Math.random() * 250) + 1;
  await page
    .context()
    .setExtraHTTPHeaders({ "x-forwarded-for": `10.${octet()}.${octet()}.${octet()}` });
}

/** Make an account and stop at setup: all a mosque's desk needs. */
export async function registerOnly(page: Page, email: string, name = "Amina Test") {
  await asNewVisitor(page);
  await page.goto("/register");
  await page.fill("#name", name);
  await page.fill("#email", email);
  await page.fill("#password", PASSWORD);
  await page.click("button[type=submit]");
  await page.waitForURL("**/begin");
}

/** Sign in as the second admin, making the account the first time it is needed. */
export async function asSecondAdmin(page: Page) {
  await asNewVisitor(page);
  await page.goto("/login");
  await page.fill("#email", ADMIN_TWO);
  await page.fill("#password", PASSWORD);
  await page.click("button[type=submit]");
  // No such account yet: the sign-in stays put, and it is made below.
  await page.waitForURL(/\/(dashboard|begin)/, { timeout: 8_000 }).catch(() => {});
  if (!/\/(dashboard|begin)/.test(page.url())) {
    await registerAndSetUp(page, { email: ADMIN_TWO, hawlStart: daysAgo(30), amount: "100" });
    // The admin pages open only for a confirmed address.
    await confirmEmail(page, ADMIN_TWO);
  }
}

/** Confirm the signed-in account's address from Settings, as its owner would. */
export async function confirmEmail(page: Page, email: string) {
  await page.goto("/settings#account");
  await page.getByRole("button", { name: "Send a confirmation link" }).click();
  await expect(page.getByText("Sent. Open the link")).toBeVisible();
  await followConfirmLink(page, email);
}

/** Open the newest confirmation link sent to `email`, and tap to confirm. */
export async function followConfirmLink(page: Page, email: string) {
  const link = linkInEmail(email, "Confirm your email for Mizan");
  expect(link, `a confirmation link for ${email}`).toBeTruthy();
  await page.goto(link!);
  await page.getByRole("button", { name: "Confirm my email" }).click();
  await expect(page.getByText("Your email is confirmed.")).toBeVisible();
}

/** Register and finish setup with real prices, a hawl, and one holding. */
export async function registerAndSetUp(
  page: Page,
  opts: { email: string; hawlStart: string; amount: string; gold?: string; silver?: string },
) {
  await asNewVisitor(page);
  await page.goto("/register");
  await page.fill("#name", "Amina Test");
  await page.fill("#email", opts.email);
  await page.fill("#password", PASSWORD);
  await page.click("button[type=submit]");
  await page.waitForURL("**/begin");

  // A new account starts in the browser's own currency; these accounts count
  // in Canadian dollars, as a visitor in Canada would see it.
  await page.click("#change-currency");
  await page.selectOption("#currency", "CAD");
  await setPrices(page, opts.gold ?? "120", opts.silver ?? "1.5");
  // The zakat day is two tiles, as in the guide; any other day is typed
  // under "Or another day".
  await setHawlStart(page, opts.hawlStart);
  await page.click("button:has-text('Continue')");
  // Figures already on this phone are offered first; these accounts add their own.
  const instead = page.getByRole("button", { name: "Add something else instead" });
  const tiles = page.getByRole("list", { name: "What it is" });
  await expect(tiles.or(instead).first()).toBeVisible();
  if (await instead.isVisible()) await instead.click();
  // One question a screen: money in the bank starts picked, then how much.
  await page.getByRole("button", { name: "Continue" }).click();
  await page.fill("#alabel", "Chequing");
  await page.fill("#aamount", opts.amount);
  await page.click("text=Add and finish");
  await page.waitForURL(/\/dashboard/);
}

/** Register and finish setup without adding anything, as someone who skips that step. */
export async function registerWithNothing(page: Page, email: string) {
  await registerOnly(page, email);
  await page.click("#change-currency");
  await page.selectOption("#currency", "CAD");
  await setPrices(page, "120", "1.5");
  await page.click("button:has-text('Continue')");
  await page.click("text=Skip for now");
  await page.waitForURL(/\/dashboard/);
}

/** Setup's zakat day, typed under "Or another day" (the tiles offer today and 1 Ramadan). */
export async function setHawlStart(page: Page, day: string) {
  await untilInteractive(page, "#hawl-other");
  if (!(await page.locator("#hawl").isVisible())) await page.click("#hawl-other");
  await page.fill("#hawl", day);
}

/**
 * The calculator says which currency it counts in, with "Change" beside it,
 * as the guide does: open the list, then pick.
 */
export async function calcCurrency(page: Page, code: string) {
  await untilInteractive(page, "#calc-change-currency");
  if (!(await page.locator("#calc-currency").isVisible())) await page.click("#calc-change-currency");
  await page.selectOption("#calc-currency", code);
}

/** The test server's own database, for what its pages cannot show or do. It waits for the server's writes. */
export function serverDatabase() {
  return createClient({ url: `file:${path.join(__dirname, "..", "e2e.db")}`, timeout: 5_000 });
}

/**
 * Make an account's gold and silver prices look saved `days` ago. The test
 * server's clock cannot be moved, so its database is changed instead.
 */
export async function agePrices(email: string, days: number) {
  const db = serverDatabase();
  try {
    await db.execute({
      sql: "update settings set metals_updated_at = ? where user_id = (select id from users where email = ?)",
      args: [new Date(Date.now() - days * 86_400_000).toISOString(), email.toLowerCase()],
    });
  } finally {
    db.close();
  }
}

/** As if `n` pages had broken in people's browsers just now, each sending its own report. */
export async function breakPages(n: number) {
  const db = serverDatabase();
  try {
    await db.batch(
      Array.from({ length: n }, (_, i) => ({
        sql: "insert into problem_reports (id, kind, page, note, locale, created_at) values (?, 'crash', '/', ?, 'en', datetime('now', '+1 minute'))",
        args: [randomUUID(), `Error number ${i + 1}`],
      })),
      "write",
    );
  } finally {
    db.close();
  }
}

/**
 * Setup's prices: filled in when they could be looked up (then "Change"
 * opens them), or asked for when they could not.
 */
export async function setPrices(page: Page, gold: string, silver: string) {
  await page.locator("#gold, #change-prices").first().waitFor();
  if (!(await page.locator("#gold").isVisible())) await page.click("#change-prices");
  await page.fill("#gold", gold);
  await page.fill("#silver", silver);
}

/**
 * Wait until React has taken over the element. A choice made before then, on
 * a page still loading, can be lost: the select shows it, but the page never
 * hears of it.
 */
export async function untilInteractive(page: Page, selector: string) {
  await page.waitForFunction(
    (sel) => {
      const el = document.querySelector(sel);
      return Boolean(el && Object.keys(el).some((key) => key.startsWith("__reactProps$")));
    },
    selector,
  );
}

export async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
}

/** Console errors other than expected 4xx responses from deliberate checks. */
export function watchConsole(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    if (/Failed to load resource: the server responded with a status of 4\d\d/.test(m.text())) return;
    errors.push(`${page.url()} :: ${m.text()}`);
  });
  page.on("pageerror", (e) => errors.push(`${page.url()} :: ${e.message}`));
  return errors;
}

/** Every id on the page is unique, so each label points at one control. */
export async function expectUniqueIds(page: Page) {
  const dupes = await page.evaluate(() => {
    const seen = new Map<string, number>();
    for (const el of document.querySelectorAll("[id]")) seen.set(el.id, (seen.get(el.id) ?? 0) + 1);
    return [...seen].filter(([, n]) => n > 1).map(([id]) => id);
  });
  expect(dupes).toEqual([]);
}
