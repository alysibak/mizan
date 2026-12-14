import { createECDH, randomBytes } from "crypto";
import fs from "fs";
import path from "path";
import { createClient } from "@libsql/client";
import { expect, test, type Page } from "@playwright/test";
import en from "../src/i18n/messages/en";
import ur from "../src/i18n/messages/ur";
import { gregorianToHijri } from "../src/lib/hijri";
import { userToday } from "../src/lib/today";
import { CRON_SECRET, PUSH_OUTBOX } from "./helpers";

const DB = `file:${path.join(__dirname, "..", "e2e.db")}`;

/**
 * A test browser cannot reach a real push service, so the phone's side is
 * made up: notifications allowed, and a subscription with real keys at a push
 * address that looks like Chrome's. It lasts the tab, as a real one lasts.
 */
async function fakePushService(page: Page, endpoint: string) {
  const ua = createECDH("prime256v1");
  ua.generateKeys();
  const keys = { p256dh: ua.getPublicKey().toString("base64url"), auth: randomBytes(16).toString("base64url") };
  await page.context().grantPermissions(["notifications"]);
  await page.addInitScript(
    ({ endpoint, keys }) => {
      // Chrome's headless shell, which CI runs, answers "denied" whatever
      // was granted, so the phone's yes is made up too.
      Object.defineProperty(Notification, "permission", { get: () => "granted", configurable: true });
      Notification.requestPermission = async () => "granted";
      const fake = {
        endpoint,
        expirationTime: null,
        options: { userVisibleOnly: true, applicationServerKey: null },
        toJSON: () => ({ endpoint, expirationTime: null, keys }),
        unsubscribe: async () => {
          sessionStorage.removeItem("fake-push");
          return true;
        },
      } as unknown as PushSubscription;
      PushManager.prototype.getSubscription = async () => (sessionStorage.getItem("fake-push") ? fake : null);
      PushManager.prototype.subscribe = async () => {
        sessionStorage.setItem("fake-push", "1");
        return fake;
      };
    },
    { endpoint, keys },
  );
}

async function kept(endpoint: string) {
  const db = createClient({ url: DB });
  try {
    const res = await db.execute({ sql: "select * from push_subscriptions where endpoint = ?", args: [endpoint] });
    return res.rows;
  } finally {
    db.close();
  }
}

async function update(endpoint: string, set: Record<string, string | number | null>) {
  const db = createClient({ url: DB });
  try {
    const cols = Object.keys(set);
    await db.execute({
      sql: `update push_subscriptions set ${cols.map((c) => `${c} = ?`).join(", ")} where endpoint = ?`,
      args: [...cols.map((c) => set[c]), endpoint],
    });
  } finally {
    db.close();
  }
}

function pushedTo(endpoint: string): { title: string; body: string; url: string; tag: string }[] {
  let raw = "";
  try {
    raw = fs.readFileSync(PUSH_OUTBOX, "utf8");
  } catch {
    return [];
  }
  return raw
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line))
    .filter((m) => m.endpoint === endpoint);
}

/** A time zone where it is daytime now, so the run sends rather than waits for morning. */
function daytimeZone(): string {
  const now = new Date();
  const zone = ["Asia/Karachi", "Europe/London", "America/New_York", "Pacific/Honolulu", "Asia/Tokyo"].find((tz) => {
    const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", hourCycle: "h23" }).format(now));
    return hour >= 9 && hour < 20;
  });
  if (!zone) throw new Error("No daytime zone");
  return zone;
}

test("a reminder that pops up: on in a tap, sent on the day in the phone's language, once, until stopped", async ({
  page,
  request,
}) => {
  const endpoint = `https://fcm.googleapis.com/fcm/send/e2e-${Date.now()}`;
  await fakePushService(page, endpoint);

  // The Urdu home page's Ramadan countdown: the phone itself will remind, so no calendar file.
  const looked = page.waitForResponse((res) => res.url().endsWith("/api/push") && res.request().method() === "GET");
  await page.goto("/ur");
  await looked;
  let downloads = 0;
  page.on("download", () => downloads++);
  await page.getByRole("button", { name: ur.ramadan.remind }).click();
  await expect(page.getByText(ur.common.reminders.on)).toBeVisible();
  await expect(page.getByText(ur.common.reminders.phoneRamadan)).toBeVisible();
  expect(downloads).toBe(0);

  // Kept: a push address, the language, the time zone and what to remind about. Nothing else.
  const [row] = await kept(endpoint);
  expect(row).toMatchObject({ locale: "ur", ramadan: 1, zakat_month: null, zakat_day: null });
  expect(Object.keys(row).sort()).toEqual(
    [
      "auth",
      "created_at",
      "endpoint",
      "id",
      "locale",
      "p256dh",
      "ramadan",
      "ramadan_sent_for",
      "timezone",
      "zakat_day",
      "zakat_month",
      "zakat_sent_for",
    ].sort(),
  );

  // Still on after a reload.
  await page.reload();
  await expect(page.getByText(ur.common.reminders.on)).toBeVisible();

  // The run needs its secret; without it, there is nothing there.
  expect((await request.get("/api/cron/push")).status()).toBe(404);
  const wrong = { headers: { Authorization: "Bearer not-the-secret" } };
  expect((await request.get("/api/cron/push", wrong)).status()).toBe(404);

  // Its zakat day is today, where it is daytime: the run sends it, in Urdu, once.
  const tz = daytimeZone();
  const today = gregorianToHijri(userToday(tz), "umalqura");
  await update(endpoint, {
    timezone: tz,
    zakat_month: today.month,
    zakat_day: Math.min(29, today.day),
    zakat_sent_for: null,
  });
  const auth = { headers: { Authorization: `Bearer ${CRON_SECRET}` } };
  const run = await request.get("/api/cron/push", auth);
  expect(run.ok()).toBe(true);
  expect((await run.json()).sent).toBeGreaterThanOrEqual(1);
  expect(pushedTo(endpoint)).toEqual([
    { endpoint, title: ur.guide.result.reminderSummary, body: ur.guide.result.reminderBody, url: "/ur", tag: "zakat" },
  ]);
  await request.get("/api/cron/push", auth);
  expect(pushedTo(endpoint)).toHaveLength(1);

  // Stop: gone from the phone and from Mizan.
  await page.getByRole("button", { name: ur.common.reminders.stop }).click();
  await expect(page.getByText(ur.common.reminders.stopped)).toBeVisible();
  await expect(page.getByRole("button", { name: ur.ramadan.remind })).toBeVisible();
  expect(await kept(endpoint)).toHaveLength(0);
});

test("My zakat's yearly reminder goes to the phone when it can, and turning it on again changes the day", async ({
  page,
}) => {
  const endpoint = `https://fcm.googleapis.com/fcm/send/e2e-my-${Date.now()}`;
  await fakePushService(page, endpoint);
  await page.goto("/my");
  await page.evaluate(() =>
    localStorage.setItem("mizan-my-v1", JSON.stringify({ zakatDay: { month: 9, day: 1 }, payments: [], history: [] })),
  );
  await page.reload();
  const day = page.getByRole("region", { name: "Your zakat day" });
  await day.getByRole("button", { name: "Remind me every year" }).click();
  await expect(day.getByText(en.common.reminders.on)).toBeVisible();
  await expect(day.getByText(/Your phone will remind you on \w+, \w+ \d+, \d{4}\./)).toBeVisible();
  expect(await kept(endpoint)).toEqual([expect.objectContaining({ locale: "en", zakat_month: 9, zakat_day: 1, ramadan: 0 })]);

  // A new day: the reminder waits to be turned on for it, and then moves.
  await day.getByRole("button", { name: "Change the day" }).click();
  // A day other than the two offered is folded under "Or another day".
  await page.getByRole("region", { name: "Choose your zakat day" }).getByText("Or another day").click();
  await page.locator("#zd-month").selectOption("1");
  await page.locator("#zd-day").selectOption("1");
  await page.getByRole("button", { name: "Use this day" }).click();
  await expect(day).toContainText("1 Muharram");
  await day.getByRole("button", { name: "Remind me every year" }).click();
  await expect(day.getByText(en.common.reminders.on)).toBeVisible();
  expect(await kept(endpoint)).toEqual([expect.objectContaining({ zakat_month: 1, zakat_day: 1 })]);
});
