import { test, expect, type Locator, type Page } from "@playwright/test";
import en from "../src/i18n/messages/en";
import { watchConsole } from "./helpers";

// On Android the Google Calendar app cannot open a calendar file, so each
// "Remind me" adds its event in Google Calendar through Google's own link,
// with the file a smaller second choice. iPhones and computers still download
// the file, as the other specs check. Where Mizan can remind the phone itself
// (phone-reminders.spec), that comes first, and the calendar is for a site
// without reminders set up or a phone that says no, as the last test checks.

const PIXEL = "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Mobile Safari/537.36";
test.use({ userAgent: PIXEL, viewport: { width: 412, height: 839 } });

const PRICES = { currency: "USD", goldPricePerGram: 100, silverPricePerGram: 1.2, asOf: "2026-12-01T12:00:00.000Z", source: "test prices" };

test.beforeEach(async ({ page }) => {
  await page.route("**/api/metals?*", (route) => route.fulfill({ json: PRICES }));
  // A site without phone reminders set up: the calendar is the way.
  await page.route("**/api/push", (route) => route.fulfill({ json: { key: null } }));
  // Google Calendar itself is not visited: a tap opens this instead.
  await page.context().route("https://calendar.google.com/**", (route) =>
    route.fulfill({ contentType: "text/html", body: "<title>Google Calendar</title>" }),
  );
});

/** The link's question to Google Calendar, checked to be one. */
async function googleEvent(link: Locator): Promise<URLSearchParams> {
  await expect(link).toHaveAttribute("target", "_blank");
  const url = new URL((await link.getAttribute("href"))!);
  expect(`${url.origin}${url.pathname}`).toBe("https://calendar.google.com/calendar/render");
  expect(url.searchParams.get("action")).toBe("TEMPLATE");
  return url.searchParams;
}

async function storedZakatDay(page: Page) {
  return page.evaluate(() => JSON.parse(localStorage.getItem("mizan-my-v1") ?? "{}").zakatDay);
}

test("the guide's answer adds next year's reminder to Google Calendar, with the file as a second choice", async ({ page }) => {
  const errors = watchConsole(page);
  await page.clock.setFixedTime(new Date("2026-12-09T10:00:00"));
  await page.goto("/guide");
  await page.getByRole("button", { name: "Cash in hand" }).click();
  await page.getByRole("button", { name: "Next" }).click();
  await page.fill("#guide-cash", "10000");
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Show my zakat" }).click();
  await expect(page.getByRole("heading", { name: /Your zakat this year/ })).toBeVisible();

  // Google Calendar's link in place of the button, with the same words.
  await expect(page.getByRole("button", { name: "Remind me next year" })).toHaveCount(0);
  const google = page.getByRole("link", { name: "Add to Google Calendar" });
  await expect(google).toBeVisible();
  const event = await googleEvent(google);
  expect(event.get("text")).toBe("Zakat: time to work it out again");
  // 29 Jumada II 1448 today; one Islamic year on is 28 November 2027, a whole day.
  expect(event.get("dates")).toBe("20271128/20271129");
  expect(event.get("details")).toMatch(/^One Islamic year has passed since you last worked out your zakat\..* http:\/\/localhost:\d+\/guide$/);
  expect(event.has("recur")).toBe(false);
  await expect(page.getByText(/to your calendar: one Islamic year from today\./)).toBeVisible();

  // Another day picked: the link follows it.
  await page.getByRole("group", { name: "Remember next year" }).getByRole("button", { name: /^1 Ramadan/ }).click();
  await expect(page.getByText(/to your calendar: your zakat day\./)).toBeVisible();
  expect((await googleEvent(google)).get("dates")).toBe("20270208/20270209");

  // The tap opens Google Calendar in a new tab, for Android to hand to the app.
  const opened = page.waitForEvent("popup");
  await google.click();
  const tab = await opened;
  await tab.waitForLoadState();
  expect(tab.url()).toContain("https://calendar.google.com/calendar/render?action=TEMPLATE&text=Zakat%3A%20time");
  await tab.close();
  expect(await storedZakatDay(page)).toEqual({ month: 9, day: 1 });

  // The file is still there, smaller, for a calendar app that takes one.
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Or download the calendar file" }).click();
  expect((await download).suggestedFilename()).toBe("zakat-reminder.ics");
  expect(errors).toEqual([]);
});

test("asking Google Calendar to remind makes today the zakat day, as the file does", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-09T10:00:00"));
  await page.addInitScript(() => {
    localStorage.setItem(
      "mizan-calculator-v1",
      JSON.stringify({ v: 1, currency: "USD", decimal: ".", goldPrice: "100", silverPrice: "1.2", standard: "silver", basis: "lunar", amounts: { cash: "10000" } }),
    );
  });
  await page.goto("/guide?answer");
  const opened = page.waitForEvent("popup");
  await page.getByRole("link", { name: "Add to Google Calendar" }).click();
  await (await opened).close();
  expect(await storedZakatDay(page)).toEqual({ month: 6, day: 29 });
  await expect(page.getByText(/to your calendar: your zakat day\./)).toBeVisible();
});

test("in Arabic, right to left, the link carries the reminder in Arabic", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-09T10:00:00"));
  await page.addInitScript(() => {
    localStorage.setItem(
      "mizan-calculator-v1",
      JSON.stringify({ v: 1, currency: "USD", decimal: ".", goldPrice: "100", silverPrice: "1.2", standard: "silver", basis: "lunar", amounts: { cash: "10000" } }),
    );
  });
  await page.goto("/ar/guide?answer");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  const google = page.getByRole("link", { name: "أضف إلى تقويم Google" });
  await expect(google).toBeVisible();
  const event = await googleEvent(google);
  expect(event.get("text")).toBe("الزكاة: حان وقت حسابها من جديد");
  expect(event.get("dates")).toBe("20271128/20271129");
  expect(event.get("details")).toMatch(/^مرّت سنة هجرية .* http:\/\/localhost:\d+\/ar\/guide$/);
  await expect(page.getByRole("button", { name: "أو نزّل ملف التقويم" })).toBeVisible();
});

test("My zakat adds the next zakat day to Google Calendar, then the Islamic year's next day, each with its file", async ({ page }) => {
  const errors = watchConsole(page);
  await page.clock.setFixedTime(new Date("2026-10-20T10:00:00"));
  await page.goto("/my");
  await page.getByRole("region", { name: "Choose your zakat day" }).getByRole("button", { name: "1 Ramadan" }).click();
  const day = page.getByRole("region", { name: "Your zakat day" });
  await expect(day).toContainText("Monday, February 8, 2027, in 111 days.");
  await expect(day.getByRole("button", { name: "Remind me every year" })).toHaveCount(0);

  // Five zakat days do not fit one link, and a Hijri day moves each year: the next one.
  const google = day.getByRole("link", { name: "Add to Google Calendar", exact: true });
  const event = await googleEvent(google);
  expect(event.get("text")).toBe("Zakat day");
  expect(event.get("dates")).toBe("20270208/20270209");
  expect(event.has("recur")).toBe(false);
  expect(event.get("details")).toMatch(/so after this one, add the next from My zakat: http:\/\/localhost:\d+\/my#zakat-day$/);
  await expect(day.getByText("Adds your next zakat day.")).toBeVisible();
  const download = page.waitForEvent("download");
  await day.getByRole("button", { name: "Or download the calendar file" }).click();
  expect((await download).suggestedFilename()).toBe("zakat-day.ics");

  // The Islamic year: its next day, with the rest of the year in the note.
  const year = day.getByRole("link", { name: "Add to Google Calendar: Ramadan begins, Feb 8" });
  const next = await googleEvent(year);
  expect(next.get("text")).toBe("Ramadan begins");
  expect(next.get("dates")).toBe("20270208/20270209");
  expect(next.get("details")).toContain("Next in the Islamic year:\nFeb 27: The last ten nights\n");
  expect(next.get("details")).toContain("Mar 9: Eid al-Fitr");
  const file = page.waitForEvent("download");
  await day.getByRole("button", { name: "Or download the whole Islamic year as a calendar file" }).click();
  expect((await file).suggestedFilename()).toBe("islamic-year.ics");
  expect(errors).toEqual([]);
});

test("My zakat's monthly plan is one monthly repeat in Google Calendar", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-10-20T10:00:00"));
  await page.goto("/shop");
  await page.locator("#tool-currency").selectOption("USD");
  await page.locator("#shop-business").fill("20000");
  await page.goto("/my");
  await page.getByRole("button", { name: "1 Ramadan" }).click();
  const given = page.getByRole("region", { name: "Give it", exact: true });
  await given.getByText("Too much at once? US$125 a month").click();
  const plan = given.getByRole("region", { name: /Too much at once/ });
  await expect(plan.getByRole("listitem")).toHaveCount(4);

  // Today's share is on the screen; the three after it repeat each month.
  const event = await googleEvent(plan.getByRole("link", { name: "Add each month to Google Calendar" }));
  expect(event.get("text")).toBe("Zakat: give or put aside US$125 a month");
  expect(event.get("dates")).toBe("20261120/20261121");
  expect(event.get("recur")).toBe("RRULE:FREQ=MONTHLY;COUNT=3");
  expect(event.get("details")).toMatch(/: US\$125 a month\. When you give it, note it in My zakat: http:\/\/localhost:\d+\/my#given$/);
  const download = page.waitForEvent("download");
  await plan.getByRole("button", { name: "Or download the calendar file" }).click();
  expect((await download).suggestedFilename()).toBe("zakat-each-month.ics");
});

test("the Ramadan reminder, the last ten nights and the make-up fasts go to Google Calendar too", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-09T10:00:00"));
  await page.goto("/ramadan");
  // A week before Ramadan: 1 Ramadan 1448 is 8 February 2027.
  const ramadan = await googleEvent(page.getByRole("link", { name: "Add to Google Calendar", exact: true }));
  expect(ramadan.get("text")).toBe("Ramadan is coming: time to work out your zakat");
  expect(ramadan.get("dates")).toBe("20270201/20270202");
  await expect(page.getByRole("button", { name: "Remind me a week before Ramadan" })).toHaveCount(0);

  // The last ten nights: one evening reminder, each night, with each night's amount in the note.
  await page.locator("#tool-currency").selectOption("USD");
  await page.locator("#nights-amount").fill("140");
  const nights = await googleEvent(page.getByRole("link", { name: "Add each night to Google Calendar" }));
  expect(nights.get("text")).toBe("The last ten nights: give tonight’s share");
  expect(nights.get("dates")).toBe("20270227T193000/20270227T194500");
  expect(nights.get("recur")).toBe("RRULE:FREQ=DAILY;COUNT=9");
  expect(nights.get("details")).toContain("Night 21 (Sat, Feb 27): US$20\nNight 22 (Sun, Feb 28): US$10\n");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Or download the calendar file" }).last().click();
  expect((await download).suggestedFilename()).toBe("last-ten-nights.ics");

  // Make-up fasts: Mondays and Thursdays from the first of them until Ramadan.
  await page.goto("/fasts");
  await page.getByRole("button", { name: "I was ill or travelling" }).click();
  await page.locator("#fasts-owed").fill("5");
  const fasts = await googleEvent(page.getByRole("link", { name: "Add Mondays and Thursdays to Google Calendar" }));
  expect(fasts.get("text")).toBe("Make up a fast");
  // 9 December 2026 is a Wednesday: the first is Thursday the 10th.
  expect(fasts.get("dates")).toBe("20261210/20261211");
  expect(fasts.get("recur")).toBe("RRULE:FREQ=WEEKLY;BYDAY=MO,TH;UNTIL=20270208");
});

test("where Mizan can remind the phone itself, Android has that first, and Google Calendar's link if the phone says no", async ({ page }) => {
  // This site has phone reminders set up, as the test server does.
  await page.unroute("**/api/push");
  await page.addInitScript(() => {
    Notification.requestPermission = async () => "denied";
  });
  await page.clock.setFixedTime(new Date("2026-12-09T10:00:00"));
  await page.addInitScript(() => {
    localStorage.setItem(
      "mizan-calculator-v1",
      JSON.stringify({ v: 1, currency: "USD", decimal: ".", goldPrice: "100", silverPrice: "1.2", standard: "silver", basis: "lunar", amounts: { cash: "10000" } }),
    );
  });
  const downloads: string[] = [];
  page.on("download", (d) => downloads.push(d.suggestedFilename()));
  await page.goto("/guide?answer");
  const remind = page.getByRole("button", { name: "Remind me next year" });
  await expect(page.getByText(/^Your phone will remind you on /)).toBeVisible();
  await expect(page.getByRole("link", { name: "Add to Google Calendar" })).toHaveCount(0);

  // Said no: no file that the phone cannot open, but Google Calendar's link in the button's place.
  await remind.click();
  await expect(page.getByText(en.common.reminders.blocked)).toBeVisible();
  const google = page.getByRole("link", { name: "Add to Google Calendar" });
  await expect(google).toBeVisible();
  await expect(remind).toHaveCount(0);
  expect(downloads).toEqual([]);
  const opened = page.waitForEvent("popup");
  await google.click();
  await (await opened).close();
  expect(await storedZakatDay(page)).toEqual({ month: 6, day: 29 });
});
