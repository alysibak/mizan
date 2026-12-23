import { expect, test } from "@playwright/test";
import { daysAgo, expectNoHorizontalScroll, registerAndSetUp, uniqueEmail, untilInteractive } from "./helpers";

// Give: what is left of this year's zakat at the top, a gift noted on its own
// page, the list a month at a time, and each gift opened to change or remove.
test("a gift is noted on its own page, changed, counted where it belongs, and removed", async ({ page }) => {
  // A year that has come round, with 12,345.67 counted: 308.64 to give.
  await registerAndSetUp(page, { email: uniqueEmail("give"), hawlStart: daysAgo(400), amount: "12345.67" });
  await page.goto("/giving");
  const top = page.getByRole("heading", { level: 1 });
  await expect(top).toContainText("To give this year");
  await expect(top).toContainText("308.64");
  await expect(page.getByText("Nothing given yet")).toBeVisible();
  await expect(page.getByText("Nothing noted yet.")).toBeVisible();

  // Noting: the one action, on its own page, with what is left as a guide.
  await page.getByRole("link", { name: "Note a gift" }).click();
  await page.waitForURL(/\/giving\/new$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Note a gift");
  await expect(page.getByText("of this year’s zakat is still to give.")).toContainText("308.64");
  await untilInteractive(page, "#amount");
  await page.fill("#amount", "100");
  await page.getByText("Add who it went to, or a note (optional)").click();
  await page.fill("#recipient", "Food bank");
  await page.getByRole("button", { name: "Save it" }).click();
  await page.waitForURL(/\/giving\?done=noted/);
  await expect(page.getByRole("status").filter({ hasText: "$100 noted" })).toBeAttached();
  await expect(top).toContainText("208.64");
  await expect(page.getByText("Given $100 of $308.64")).toBeVisible();
  const line = page.getByRole("link", { name: /^Food bank/ });
  await expect(line).toContainText("$100");
  await expectNoHorizontalScroll(page);

  // Changing it: its own page, named by who it went to.
  await line.click();
  await page.waitForURL(/\/giving\/[^/]+$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Food bank");
  await expect(page.locator("#recipient")).toHaveValue("Food bank");
  await untilInteractive(page, "#amount");
  await page.fill("#amount", "120");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.waitForURL(/\/giving\?done=saved/);
  await expect(page.getByRole("status").filter({ hasText: "Saved" })).toBeAttached();
  await expect(top).toContainText("188.64");

  // Interest given away is not zakat: the year's figure goes back, the line
  // says what it was, and the totals of every year carry it.
  await page.getByRole("link", { name: /^Food bank/ }).click();
  await untilInteractive(page, "#amount");
  await page.getByRole("radio", { name: "Interest given away" }).check();
  // The groups the Quran names are for zakat only.
  await expect(page.locator("#asnaf")).toHaveCount(0);
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.waitForURL(/\/giving\?done=saved/);
  await expect(top).toContainText("308.64");
  await expect(page.getByRole("link", { name: /^Food bank/ })).toContainText("Interest given away");
  const totals = page.getByRole("region", { name: "In all years" });
  await expect(totals).toContainText("Interest given away");
  await expect(totals).toContainText("$120");

  // Removing it: at the end of its page, after a question.
  await page.getByRole("link", { name: /^Food bank/ }).click();
  await page.waitForURL(/\/giving\/[^/]+$/);
  const gift = new URL(page.url()).pathname;
  let asked = "";
  page.once("dialog", (dialog) => {
    asked = dialog.message();
    void dialog.accept();
  });
  await page.getByRole("button", { name: "Remove this gift" }).click();
  await page.waitForURL(/\/giving\?done=removed/);
  expect(asked).toBe("Remove this gift ($120)?");
  await expect(page.getByRole("status").filter({ hasText: "Removed" })).toBeAttached();
  await expect(page.getByText("Nothing noted yet.")).toBeVisible();
  expect((await page.request.get(gift)).status()).toBe(404);
});

test("changing a gift checks it whole, and keeps the groups to zakat", async ({ page }) => {
  await registerAndSetUp(page, { email: uniqueEmail("give-api"), hawlStart: daysAgo(30), amount: "5000" });
  const send = (url: string, method: string, body: unknown) =>
    page.evaluate(
      async ([u, m, b]) => {
        const res = await fetch(u as string, { method: m as string, headers: { "content-type": "application/json" }, body: JSON.stringify(b) });
        return { status: res.status, body: (await res.json()) as Record<string, unknown> };
      },
      [url, method, body],
    );
  const made = await send("/api/giving", "POST", { amount: 40, type: "zakat", asnaf: "miskin", date: "2026-02-01" });
  expect(made.status).toBe(201);
  const id = made.body.id as string;
  // A change sends the whole gift: one without its kind is refused, not made sadaqah.
  expect((await send(`/api/giving/${id}`, "PATCH", { amount: 50, date: "2026-02-01" })).status).toBe(400);
  expect((await send(`/api/giving/${id}`, "PATCH", { amount: 50, type: "zakat" })).status).toBe(400);
  const changed = await send(`/api/giving/${id}`, "PATCH", { amount: 50, type: "fitr", asnaf: "miskin", date: "2026-02-01" });
  expect(changed.status).toBe(200);
  expect(changed.body).toMatchObject({ amount: 50, type: "fitr", asnaf: null });
  expect((await send("/api/giving/not-a-gift", "PATCH", { amount: 5, type: "zakat", date: "2026-02-01" })).status).toBe(404);
});
