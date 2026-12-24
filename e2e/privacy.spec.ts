import { createHash } from "crypto";
import path from "path";
import { createClient } from "@libsql/client";
import { expect, test } from "@playwright/test";
import { CRON_SECRET, registerWithNothing, uniqueEmail } from "./helpers";

// Promises on /privacy that only a running site can show are kept. That the
// code moving a phone's figures is never sent is in my.spec.ts, with the move.

test("the privacy page names every cookie Mizan leaves", async ({ page }) => {
  await registerWithNothing(page, uniqueEmail("cookies"));
  await page.goto("/calculator");
  const left = [...new Set((await page.context().cookies()).map((c) => c.name))].sort();
  expect(left).toEqual(["mizan-lang", "mizan_session", "mizan_signed_in"]);
  await page.goto("/privacy");
  for (const name of left) await expect(page.getByText(name, { exact: true })).toBeVisible();
});

test("a network address cannot be worked back, and the daily run clears what was kept for a while", async ({ request }) => {
  const db = createClient({ url: `file:${path.join(__dirname, "..", "e2e.db")}` });
  const hours = (n: number) => new Date(Date.now() + n * 3_600_000).toISOString();
  const [late, waiting] = ["a", "b"].map((c) => c.repeat(64));
  const oldCount = `login:${"c".repeat(32)}`;
  await db.batch([
    { sql: "insert into phone_moves (id, sealed, expires_at) values (?, 'v1.AAAA.AAAA', ?)", args: [late, hours(-1)] },
    { sql: "insert into phone_moves (id, sealed, expires_at) values (?, 'v1.AAAA.AAAA', ?)", args: [waiting, hours(1)] },
    { sql: "insert into auth_attempts (key, window_start, count) values (?, ?, 3)", args: [oldCount, hours(-2)] },
  ]);
  const counts = async () => (await db.execute("select key from auth_attempts")).rows.map((r) => String(r.key));

  // One request, counted for its network. A plain hash of the address would be found by trying every address.
  const address = "203.0.113.77";
  const before = await counts();
  await request.post("/api/journey", { data: { step: "home" }, headers: { "x-forwarded-for": address } });
  const mine = (await counts()).filter((k) => k.startsWith("journey:") && !before.includes(k));
  expect(mine).toHaveLength(1);
  for (const plain of [address, `mizan-rate:${address}`]) {
    expect(mine[0]).not.toContain(createHash("sha256").update(plain).digest("hex").slice(0, 32));
  }

  const auth = { headers: { authorization: `Bearer ${CRON_SECRET}` } };
  expect((await request.get("/api/cron/reminders", auth)).ok()).toBe(true);
  const copies = await db.execute({ sql: "select id from phone_moves where id in (?, ?)", args: [late, waiting] });
  expect(copies.rows.map((r) => r.id)).toEqual([waiting]);
  expect(await counts()).not.toContain(oldCount);
  expect(await counts()).toContain(mine[0]);
  db.close();
});
