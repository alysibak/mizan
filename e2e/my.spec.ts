import { test, expect, type Page } from "@playwright/test";
import {
  PASSWORD,
  agePrices,
  asNewVisitor,
  registerAndSetUp,
  registerOnly,
  registerWithNothing,
  setPrices,
  uniqueEmail,
  calcCurrency,
} from "./helpers";

// My zakat: one person's zakat year, fed by every page and kept on the phone.

test.beforeEach(async ({ page }) => {
  await page.route("**/api/metals?*", (route) =>
    route.fulfill({ json: { currency: "USD", goldPricePerGram: 100, silverPricePerGram: 1.2, source: "test" } }),
  );
  await page.clock.setFixedTime(new Date("2026-10-20T10:00:00"));
});

test("a newcomer sees two numbered steps: work it out, then a zakat day chosen with one tap and a yearly reminder", async ({ page }) => {
  await page.goto("/my");
  const steps = page.getByRole("main").locator("ol").first().locator(":scope > li");
  await expect(steps).toHaveCount(2);
  const work = page.getByRole("region", { name: "Work out your zakat" });
  await expect(work.getByRole("link", { name: "Work it out, step by step" })).toHaveAttribute("href", "/guide");
  // Nothing worked out yet: no figure, and nothing to keep safe.
  await expect(page.getByRole("region", { name: "This year’s zakat", exact: true })).toHaveCount(0);

  await page.getByRole("region", { name: "Choose your zakat day" }).getByRole("button", { name: "1 Ramadan" }).click();
  const day = page.getByRole("region", { name: "Your zakat day" });
  await expect(day).toContainText("1 Ramadan");
  await expect(day).toContainText("Monday, February 8, 2027, in 111 days.");
  const download = page.waitForEvent("download");
  await day.getByRole("button", { name: "Remind me every year" }).click();
  expect((await download).suggestedFilename()).toBe("zakat-day.ics");
  // Something kept now, so a third step: keep it safe.
  await expect(steps).toHaveCount(3);
  await expect(page.getByRole("region", { name: "Keep it safe" })).toBeVisible();

  // Kept for next time.
  await page.reload();
  await expect(page.getByRole("region", { name: "Your zakat day" })).toContainText("1 Ramadan");
  await expect(page.getByRole("heading", { name: "Choose your zakat day" })).toHaveCount(0);

  // Changing it shows the guide's and setup's tiles, the day kept marked.
  await page.getByRole("button", { name: "Change the day" }).click();
  const tiles = page.getByRole("group", { name: "Choose your zakat day" });
  await expect(tiles.getByRole("button", { name: "1 Ramadan" })).toHaveAttribute("aria-pressed", "true");
  await expect(tiles.getByRole("button", { name: /^Today: / })).toHaveAttribute("aria-pressed", "false");
});

test("what is worked out anywhere is here; payments are noted until it is all given, then kept in a record", async ({ page }) => {
  await page.goto("/shop");
  await page.locator("#tool-currency").selectOption("USD");
  await page.locator("#shop-business").fill("30000");
  await page.getByRole("link", { name: /Saved in My zakat/ }).click();
  await page.waitForURL("**/my");

  const year = page.getByRole("region", { name: "This year’s zakat" });
  await expect(year).toContainText("US$750");
  // How it was worked out is folded until asked for.
  await expect(year.getByText("Business stock for sale")).toBeHidden();
  await year.getByText("How it was worked out").click();
  await expect(year.getByText("Business stock for sale")).toBeVisible();

  const given = page.getByRole("region", { name: "Give it", exact: true });
  await given.getByRole("button", { name: "I gave part of it" }).click();
  await page.locator("#my-amount").fill("300");
  await page.locator("#my-to").fill("My brother");
  await page.getByRole("button", { name: "Add to what I have given" }).click();
  await expect(given).toContainText("US$300 of US$750 · US$450 left");
  await expect(given).toContainText("My brother");

  // The calculator sees the same total given.
  await page.goto("/calculator");
  await expect(page.locator("#calc-given")).toHaveValue("300");

  // What is left, given in one tap.
  await page.goto("/my");
  await page.getByRole("button", { name: "I gave the US$450 left" }).click();
  await expect(page.getByRole("region", { name: "Give it", exact: true })).toContainText("US$750 of US$750 · all given");
  await page.getByRole("button", { name: "Close this year and keep a record" }).click();
  const record = page.getByRole("region", { name: "Your record" });
  await expect(record).toContainText("1448 AH");
  await expect(record).toContainText("US$750 given of US$750");
});

test("a copy can be saved and restored on another phone", async ({ page, browser }) => {
  await page.goto("/my#zakat-day");
  await page.getByRole("button", { name: "1 Ramadan" }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save a copy" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("mizan-2026-10-20.json");
  const path = await file.path();

  // A fresh phone: nothing kept, then the copy restored.
  const other = await browser.newPage();
  await other.goto(new URL("/my", page.url()).toString());
  await expect(other.getByRole("region", { name: "Choose your zakat day" })).toBeVisible();
  await other.locator("input[type=file]").setInputFiles(path!);
  await expect(other.getByRole("status")).toHaveText("Restored. Everything from your copy is back.");
  await expect(other.getByRole("region", { name: "Your zakat day" })).toContainText("1 Ramadan");
  await other.close();
});

test("bank interest set aside on its page is a to-do until it is given away", async ({ page }) => {
  await page.goto("/interest");
  await page.locator("#tool-currency").selectOption("USD");
  await page.locator("#interest-balance").fill("10000");
  await page.locator("#interest-paid").fill("300");
  await page.goto("/my");
  await expect(page.getByRole("region", { name: "Also to do" })).toContainText("Give away the bank interest");
  await expect(page.getByText("US$300 to give away")).toBeVisible();

  await page.goto("/interest");
  await page.getByRole("checkbox", { name: /I have given away/ }).check();
  await page.goto("/my");
  await expect(page.getByText("Give away the bank interest you set aside")).toHaveCount(0);
  await expect(page.getByText("US$300 given away")).toBeVisible();
});

test("opening an account brings My zakat along: the year starts on the zakat day, and what was given is in the ledger", async ({ page }) => {
  await page.goto("/my");
  await page.evaluate(() => {
    localStorage.setItem(
      "mizan-calculator-v1",
      JSON.stringify({
        v: 1,
        currency: "USD",
        decimal: ".",
        goldPrice: "100",
        silverPrice: "1.2",
        pricesAsOf: "2026-10-19T10:00:00.000Z",
        amounts: { cash: "20000" },
        byWeight: {},
        grams: {},
        purity: {},
        portions: {},
        debts: "",
        standard: "silver",
        basis: "lunar",
        jewelleryCounted: false,
        given: "150",
      }),
    );
    localStorage.setItem(
      "mizan-my-v1",
      JSON.stringify({
        zakatDay: { month: 9, day: 1 },
        payments: [{ id: "a", day: "2026-10-01", amount: 150, to: "Masjid al-Noor" }],
        history: [],
      }),
    );
  });
  await asNewVisitor(page);
  await page.goto("/register?from=calculator");
  await page.fill("#name", "Hub Test");
  await page.fill("#email", uniqueEmail("hub"));
  await page.fill("#password", PASSWORD);
  await page.click("button[type=submit]");
  await page.waitForURL("**/begin");

  // 1 Ramadan 1447 fell on 18 February 2026: that is when this year began.
  await expect(page.locator("#hawl")).toHaveValue("2026-02-18");
  await expect(page.getByText("From My zakat: your zakat day, 1 Ramadan")).toBeVisible();
  await page.click("button:has-text('Continue')");
  await expect(page.getByText("Zakat already given (1 payment)")).toBeVisible();
  await page.click("text=Bring these in and finish");
  await page.waitForURL(/\/dashboard/);

  await page.goto("/giving");
  await expect(page.getByText("Masjid al-Noor").first()).toBeVisible();
  // The payment now lives in the ledger, so it is not kept twice on the phone.
  const kept = await page.evaluate(() => JSON.parse(localStorage.getItem("mizan-my-v1") ?? "{}"));
  expect(kept.payments).toEqual([]);
  expect(kept.zakatDay).toEqual({ month: 9, day: 1 });

  // Signed in, My zakat points to the ledger rather than starting again.
  await page.goto("/my");
  const year = page.getByRole("region", { name: "This year’s zakat" });
  await expect(year).toContainText("Your account keeps this year’s zakat");
  await expect(page.getByRole("link", { name: "Open a free account" })).toHaveCount(0);
  await year.getByRole("link", { name: "Open my account" }).click();
  await page.waitForURL(/\/dashboard/);
});

test("someone already signed in adds what they worked out on this phone to the ledger they have", async ({ page }) => {
  await registerAndSetUp(page, { email: uniqueEmail("phone"), hawlStart: "2026-01-01", amount: "1000" });
  await expect(page.getByText("You have figures on this phone")).toHaveCount(0);

  await page.goto("/calculator");
  await calcCurrency(page, "CAD");
  await page.fill("#calc-cash", "2000");
  await page.fill("#calc-bank", "1000");
  await page.goto("/my");
  await page.getByRole("button", { name: "I gave part of it" }).click();
  await page.locator("#my-amount").fill("25");
  await page.locator("#my-to").fill("Food bank");
  await page.getByRole("button", { name: "Add to what I have given" }).click();

  // The dashboard says they are waiting; the calculator offers the ledger, not a new account.
  await page.goto("/dashboard");
  await expect(page.getByText("You have figures on this phone")).toBeVisible();
  await page.goto("/calculator");
  await expect(page.getByRole("link", { name: "Make a free account" })).toHaveCount(0);
  await page.getByRole("link", { name: "Add to my account" }).click();
  await page.waitForURL("**/assets#from-phone");

  const card = page.getByRole("region", { name: "From this phone" });
  await expect(card.getByRole("checkbox")).toHaveCount(3);
  // The bank balance is already in the ledger as "Chequing": leave it out.
  await card.getByRole("checkbox", { name: /Money in the bank/ }).uncheck();
  await card.getByRole("button", { name: "Add the 2 ticked" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Added" })).toBeVisible();
  await expect(page.getByRole("link", { name: /^Cash in hand/ })).toContainText("2,000");
  // Only the one bank account the ledger already had: two lines in all.
  await expect(page.getByRole("link", { name: /Updated today/ })).toHaveCount(2);

  await page.goto("/giving");
  await expect(page.getByText("Food bank").first()).toBeVisible();
  await page.goto("/dashboard");
  await expect(page.getByText("You have figures on this phone")).toHaveCount(0);
});

test("with nothing added yet, Home offers what this phone worked out, and asks about prices once there is something to weigh", async ({
  page,
}) => {
  const email = uniqueEmail("empty");
  await registerWithNothing(page, email);
  await agePrices(email, 55);

  // One step to take, and nothing yet to weigh or price.
  await page.goto("/dashboard");
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText("Nothing added yet");
  await expect(main.getByRole("link", { name: "Add what I own", exact: true })).toBeVisible();
  await expect(main.getByRole("heading", { name: /gold and silver prices/ })).toHaveCount(0);

  // Worked out on the calculator first: Home offers those figures instead, in one tap.
  await page.goto("/calculator");
  await calcCurrency(page, "CAD");
  await page.fill("#calc-cash", "2000");
  await page.fill("#calc-bank", "9000");
  await page.goto("/dashboard");
  const card = main.getByRole("region", { name: "You worked these out on this phone" });
  await expect(card.getByRole("checkbox")).toHaveCount(2);
  await expect(main.getByRole("link", { name: "Add what I own", exact: true })).toHaveCount(0);
  await card.getByRole("button", { name: "Add them to my account" }).click();
  await expect(main.getByRole("heading", { level: 1 })).not.toHaveText("Nothing added yet");
  await expect(page.getByText("You have figures on this phone")).toHaveCount(0);

  // Now the prices matter: how old they are, and one tap for today's.
  const prices = main.getByRole("region", { name: "Update gold and silver prices" });
  await expect(prices).toContainText("from 55 days ago");
  await prices.getByRole("button", { name: "Use today’s prices" }).click();
  await expect(prices).toHaveCount(0);
});

test("what is left can be spread over the months before the zakat day, with a reminder each month", async ({ page }) => {
  await page.goto("/shop");
  await page.locator("#tool-currency").selectOption("USD");
  await page.locator("#shop-business").fill("20000");
  await page.goto("/my");
  const given = page.getByRole("region", { name: "Give it", exact: true });
  await expect(given).toContainText("what is left can be spread over the months before it");

  await page.getByRole("button", { name: "1 Ramadan" }).click();
  // The plan is offered by its amount, and opens when tapped.
  const offer = given.getByText("Too much at once? US$125 a month");
  await offer.click();
  const plan = given.getByRole("region", { name: /Too much at once/ });
  await expect(plan.getByRole("listitem")).toHaveCount(4);
  await expect(plan.getByRole("listitem").first()).toContainText("Today");
  const download = page.waitForEvent("download");
  await plan.getByRole("button", { name: "Remind me each month" }).click();
  expect((await download).suggestedFilename()).toBe("zakat-each-month.ics");

  // This month's share given: the plan moves on to next month.
  await given.getByRole("button", { name: "I gave part of it" }).click();
  await page.locator("#my-amount").fill("125");
  await page.getByRole("button", { name: "Add to what I have given" }).click();
  await expect(plan.getByRole("listitem")).toHaveCount(3);
  await expect(plan.getByRole("listitem").first()).toContainText("Nov");
  await expect(offer).toBeVisible();
});

test("zakat whose day has passed is owed now, not spread over months", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2027-02-18T10:00:00"));
  await page.goto("/shop");
  await page.locator("#tool-currency").selectOption("USD");
  await page.locator("#shop-business").fill("20000");
  await page.evaluate(() => localStorage.setItem("mizan-my-v1", JSON.stringify({ zakatDay: { month: 9, day: 1 } })));
  await page.goto("/my");
  const given = page.getByRole("region", { name: "Give it", exact: true });
  await expect(given).toContainText("Your zakat day was 10 days ago, so what is left is owed now");
  await expect(given.getByText(/Too much at once/)).toHaveCount(0);
});

test("zakat given before its day counts when the day comes, and a closed year asks for nothing until the next", async ({ page }) => {
  // 1 Ramadan is 8 February 2027, then 28 January 2028.
  await page.clock.setFixedTime(new Date("2027-01-20T10:00:00"));
  await page.goto("/shop");
  await page.locator("#tool-currency").selectOption("USD");
  await page.locator("#shop-business").fill("20000");
  await page.evaluate(() => localStorage.setItem("mizan-my-v1", JSON.stringify({ zakatDay: { month: 9, day: 1 } })));
  await page.goto("/my");
  const given = page.getByRole("region", { name: "Give it", exact: true });
  const record = page.getByRole("region", { name: "Your record" });
  const close = given.getByRole("button", { name: "Close this year and keep a record" });
  await given.getByRole("button", { name: "I gave all US$500" }).click();
  await expect(given).toContainText("US$500 of US$500 · all given");
  // The day is still to come: nothing to close yet, and when to look again.
  await expect(given).toContainText("Your zakat day is Monday, February 8, 2027. Look at your figures again that day");
  await expect(close).toHaveCount(0);

  // On the day there is more to count: only what is missing is asked for.
  await page.clock.setFixedTime(new Date("2027-02-08T10:00:00"));
  await page.goto("/shop");
  await page.locator("#shop-business").fill("24000");
  await page.goto("/my");
  await expect(given).toContainText("US$500 of US$600 · US$100 left");
  await given.getByRole("button", { name: "I gave the US$100 left" }).click();
  await close.click();
  await expect(record).toContainText("1448 AH");
  await expect(record).toContainText("US$600 given of US$600");

  // Closed: My zakat, the home page and the calculator all say so.
  await expect(given).toContainText("US$600 of US$600 · all given");
  await expect(given).toContainText("Nothing more to give until your next zakat day, Friday, January 28, 2028.");
  await page.goto("/");
  const welcome = page.getByRole("region", { name: "Welcome back" });
  await expect(welcome).toContainText("US$600");
  await expect(welcome).toContainText("All given. May Allah accept it from you.");
  await page.goto("/calculator");
  await expect(page.getByText("All given. May Allah accept it from you.")).toBeVisible();
  await expect(page.locator("#calc-given")).toHaveCount(0);

  // The next year's can be started early, and is not mixed with this one's.
  await page.clock.setFixedTime(new Date("2027-03-15T10:00:00"));
  await page.goto("/my");
  await given.getByText("Give some of next year’s zakat early").click();
  await expect(given.getByText(/Too much at once\? US\$\d+ a month/)).toBeVisible();
  await page.locator("#my-amount").fill("50");
  await page.getByRole("button", { name: "Add to what I have given" }).click();
  await expect(given).toContainText("US$50 of US$600 · US$550 left");
  await expect(record).toContainText("US$600 given of US$600");
  await page.clock.setFixedTime(new Date("2028-01-28T10:00:00"));
  await page.goto("/");
  await expect(welcome).toContainText("Still to give: US$550");
});

test("a year that was never closed goes into the record by itself, and what was left of it can still be given", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2027-02-10T10:00:00"));
  await page.goto("/shop");
  await page.locator("#tool-currency").selectOption("USD");
  await page.locator("#shop-business").fill("20000");
  await page.evaluate(() => localStorage.setItem("mizan-my-v1", JSON.stringify({ zakatDay: { month: 9, day: 1 } })));
  await page.goto("/calculator");
  await page.getByText("Giving it in parts?").click();
  await page.locator("#calc-given").fill("300");
  await page.goto("/my");
  const given = page.getByRole("region", { name: "Give it", exact: true });
  await expect(given).toContainText("US$300 of US$500 · US$200 left");

  // Nearly a year on, last year's giving is not taken for this one's.
  await page.clock.setFixedTime(new Date("2028-01-10T10:00:00"));
  await page.goto("/");
  const welcome = page.getByRole("region", { name: "Welcome back" });
  await expect(welcome).toContainText("US$500");
  await expect(welcome).not.toContainText("Still to give");
  await page.goto("/calculator");
  await page.getByText("Giving it in parts?").click();
  await expect(page.locator("#calc-given")).toHaveValue("");
  await page.locator("#calc-given").fill("100");
  await expect(page.getByText("Still to give: US$400")).toBeVisible();
  await page.goto("/my");
  await expect(given).toContainText("US$100 of US$500 · US$400 left");
  const record = page.getByRole("region", { name: "Your record" });
  await expect(record).toContainText("1448 AH");
  await expect(record).toContainText("US$300 given of US$500");
  // What was left of it is still owed.
  const todo = page.getByRole("link", { name: "1448 AH · US$200 left" });
  await expect(todo).toBeVisible();
  await record.getByRole("button", { name: "I gave the US$200 left" }).click();
  await expect(record).toContainText("US$500 given of US$500");
  await expect(todo).toHaveCount(0);
  await expect(given).toContainText("US$100 of US$500 · US$400 left");
});

test("gold moving after it is all given asks for no more; something left out does, once the year is open again", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2027-02-08T10:00:00"));
  await page.goto("/my");
  await page.evaluate(() => {
    localStorage.setItem(
      "mizan-calculator-v1",
      JSON.stringify({
        v: 1,
        currency: "USD",
        decimal: ".",
        goldPrice: "100",
        silverPrice: "1.2",
        pricesAsOf: "2027-02-08T09:00:00.000Z",
        amounts: { cash: "19000" },
        byWeight: { gold: true },
        grams: { gold: "10" },
        purity: { gold: "1" },
      }),
    );
    localStorage.setItem("mizan-my-v1", JSON.stringify({ zakatDay: { month: 9, day: 1 } }));
  });
  await page.reload();
  const year = page.getByRole("region", { name: "This year’s zakat" });
  const given = page.getByRole("region", { name: "Give it", exact: true });
  await given.getByRole("button", { name: "I gave all US$500" }).click();

  // Gold rises, before the year is closed and after: what was given then was all of it.
  await page.route("**/api/metals?*", (route) =>
    route.fulfill({ json: { currency: "USD", goldPricePerGram: 180, silverPricePerGram: 1.2, source: "test" } }),
  );
  await page.clock.setFixedTime(new Date("2027-02-14T10:00:00"));
  await page.reload();
  await expect(given).toContainText("US$500 of US$500 · all given");
  await given.getByRole("button", { name: "Close this year and keep a record" }).click();
  await page.reload();
  await expect(given).toContainText("US$500 of US$500 · all given");
  await expect(year).toContainText("US$500");

  // A bank account left out: the figures say more, and the year can be opened again for it.
  await page.goto("/calculator");
  await page.locator("#calc-bank").fill("4000");
  await expect(page.locator("#result")).toContainText("US$620");
  await page.goto("/");
  const welcome = page.getByRole("region", { name: "Welcome back" });
  await expect(welcome).toContainText("US$620");
  await expect(welcome).not.toContainText("All given");
  await page.goto("/my");
  await expect(year).toContainText("US$620");
  await given.getByRole("button", { name: "Left something out? Open this year again" }).click();
  await expect(given).toContainText("US$500 of US$620 · US$120 left");
  await expect(page.getByRole("region", { name: "Your record" })).toHaveCount(0);
});

test("close to the zakat day, the figure says so and leads back to the answers", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2027-01-30T10:00:00"));
  await page.goto("/shop");
  await page.locator("#tool-currency").selectOption("USD");
  await page.locator("#shop-business").fill("20000");
  await page.evaluate(() => localStorage.setItem("mizan-my-v1", JSON.stringify({ zakatDay: { month: 9, day: 1 } })));
  await page.goto("/my");
  const year = page.getByRole("region", { name: "This year’s zakat" });
  await expect(year.getByRole("link", { name: "Your zakat day is in 9 days: update your figures" })).toHaveAttribute(
    "href",
    "/guide?change",
  );
  await expect(year.getByRole("link", { name: "Change my answers" })).toHaveAttribute("href", "/guide?change");
});

test("once there is a zakat day, My zakat offers a place on the home screen", async ({ page }) => {
  await page.goto("/my#zakat-day");
  await expect(page.getByRole("region", { name: "On your home screen" })).toHaveCount(0);
  await page.getByRole("button", { name: "1 Ramadan" }).click();
  const hint = page.getByRole("region", { name: "On your home screen" });
  await expect(hint).toContainText("Add to Home Screen");
  await hint.getByRole("button", { name: "Dismiss" }).click();
  await expect(hint).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("region", { name: "Your zakat day" })).toBeVisible();
  await expect(page.getByRole("region", { name: "On your home screen" })).toHaveCount(0);
});

test("everything moves to a new phone with a code, once, without an account", async ({ page, browser }) => {
  // Everything either phone sends, to see that the code is never in it.
  const sent: string[] = [];
  const watch = (p: Page) => p.on("request", (r) => sent.push(`${r.url()} ${r.postData() ?? ""}`));
  watch(page);
  await page.goto("/shop");
  await page.locator("#tool-currency").selectOption("USD");
  await page.locator("#shop-business").fill("20000");
  await page.goto("/my#zakat-day");
  await page.getByRole("button", { name: "1 Ramadan" }).click();
  await page.getByRole("button", { name: "I gave part of it" }).click();
  await page.locator("#my-amount").fill("125");
  await page.locator("#my-to").fill("Masjid al-Noor");
  await page.getByRole("button", { name: "Add to what I have given" }).click();

  // The old phone: a code and a picture to scan.
  const move = page.getByRole("region", { name: "Getting a new phone?" });
  await move.getByRole("button", { name: "Move to a new phone" }).click();
  const shown = move.getByRole("status");
  await expect(shown).toContainText("Works once");
  const code = (await shown.locator("[data-code]").innerText()).trim();
  expect(code).toMatch(/^[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/);
  const picture = shown.getByRole("img", { name: /A picture to scan/ });
  await expect(picture).toBeVisible();
  const link = /https?:\/\/\S+/.exec((await picture.getAttribute("aria-label"))!)![0];
  expect(link).toContain(code.replace("-", ""));

  // The new phone, scanning the picture: one tap brings it all.
  const fresh = await browser.newContext();
  const other = await fresh.newPage();
  watch(other);
  await other.goto(link);
  const arrive = other.getByRole("region", { name: "From your old phone" });
  await arrive.getByRole("button", { name: "Bring it here" }).click();
  await expect(other.getByText("Brought over. Everything from your old phone is here.")).toBeVisible();
  await expect(other.getByRole("region", { name: "Your zakat day" })).toContainText("1 Ramadan");
  await expect(other.getByRole("region", { name: "Give it", exact: true })).toContainText("Masjid al-Noor");
  expect(new URL(other.url()).hash).toBe("");
  expect(sent.some((s) => s.includes("/api/move/claim"))).toBe(true);
  expect(sent.filter((s) => s.includes(code) || s.includes(code.replace("-", "")))).toEqual([]);
  await fresh.close();

  // A third phone typing the same code: it has been used.
  const third = await browser.newContext();
  const late = await third.newPage();
  await late.goto(new URL("/my", page.url()).toString());
  await late.getByRole("button", { name: "Bring everything over with a code" }).click();
  await late.getByLabel("The code from your old phone").fill(code.toLowerCase());
  await late.getByRole("button", { name: "Bring it here" }).click();
  await expect(late.getByRole("region", { name: "From your old phone" }).getByRole("alert")).toContainText("already used");
  await third.close();
});

test("the Menu leads to moving phones: bringing it over on a new phone, sending it from an old one", async ({ page }) => {
  await page.goto("/sadaqah");
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("dialog", { name: "Menu" }).getByRole("link", { name: "Move to a new phone" }).click();
  await page.waitForURL("**/my#move");
  // Nothing kept here yet: this is the new phone.
  await expect(page.getByRole("region", { name: "From your old phone" }).getByLabel("The code from your old phone")).toBeVisible();

  await page.evaluate(() => localStorage.setItem("mizan-my-v1", JSON.stringify({ zakatDay: { month: 9, day: 1 } })));
  await page.goto("/sadaqah");
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("dialog", { name: "Menu" }).getByRole("link", { name: "Move to a new phone" }).click();
  await page.waitForURL("**/my#move");
  await expect(page.getByRole("region", { name: "Getting a new phone?" })).toBeInViewport();
});

test("a phone with nothing kept is not asked to keep it safe", async ({ page }) => {
  await page.goto("/my");
  // A first visit shows the two steps to take, and nothing yet to keep safe.
  await expect(page.getByRole("region", { name: "Work out your zakat" })).toBeVisible();
  await expect(page.getByRole("region", { name: "This year’s zakat", exact: true })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Keep it safe" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "restore a saved copy" })).toBeVisible();
});

test("this year's figures can be sent to family or the imam to check", async ({ page }) => {
  await page.goto("/shop");
  await page.locator("#tool-currency").selectOption("USD");
  await page.locator("#shop-business").fill("20000");
  await page.goto("/my#zakat-day");
  await page.getByRole("button", { name: "1 Ramadan" }).click();
  const year = page.getByRole("region", { name: "This year’s zakat" });
  const send = year.getByRole("link", { name: "Send to family or the imam" });
  const text = new URL((await send.getAttribute("href"))!).searchParams.get("text")!;
  expect(text).toContain("My zakat for 1448 AH");
  expect(text).toContain("Zakat day: 1 Ramadan");
  expect(text).toContain("Zakat: US$500");
  expect(text).toContain("What I counted:");
  expect(text).toMatch(/\/my$/);
});

test("setup offers this phone's figures with one button, and Home asks for one thing at a time", async ({ page }) => {
  await page.route("**/api/metals?*", (route) =>
    route.fulfill({ json: { currency: "CAD", goldPricePerGram: 120, silverPricePerGram: 1.5, source: "test" } }),
  );
  await asNewVisitor(page);
  await page.goto("/calculator");
  await calcCurrency(page, "CAD");
  await page.fill("#calc-cash", "2000");
  await registerOnly(page, uniqueEmail("one-button"));
  await page.click("#change-currency");
  await page.selectOption("#currency", "CAD");
  await setPrices(page, "120", "1.5");
  await page.click("button:has-text('Continue')");

  // The figures already worked out are the one big button; typing waits to be asked for.
  await expect(page.getByRole("button", { name: "Bring these in and finish" })).toBeVisible();
  await expect(page.locator("#aamount")).toHaveCount(0);
  await page.getByRole("button", { name: "Add something else instead" }).click();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByRole("button", { name: "Bring these in and finish" })).toBeVisible();
  await page.getByRole("button", { name: "Add something else instead" }).click();
  // Money in the bank starts picked; how much is the next screen.
  await page.getByRole("button", { name: "Continue" }).click();
  await page.fill("#aamount", "18000");
  await page.click("text=Add and finish");
  await page.waitForURL(/\/dashboard\?welcome=1/);

  // The figures still on this phone are the one thing asked; "You are set up"
  // and what is left of getting started wait their turn.
  await expect(page.getByText("You have figures on this phone")).toBeVisible();
  await expect(page.getByText("You are set up.")).toHaveCount(0);
  await expect(page.getByText("Getting started")).toHaveCount(0);

  // With the phone's figures gone, the welcome is next; dismissed, what is
  // left to do follows, before the rest of Mizan.
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  const welcome = page.getByRole("region", { name: "You are set up." });
  await expect(welcome).toBeVisible();
  await expect(page.getByText("Getting started")).toHaveCount(0);
  await welcome.getByRole("button", { name: "Dismiss" }).click();
  await expect(page.getByText("Getting started")).toBeVisible();
  const order = await page.evaluate(() => {
    const at = (text: string) =>
      [...document.querySelectorAll("main h2, main p")].findIndex((el) => el.textContent?.trim().startsWith(text));
    return { list: at("Getting started"), rest: at("Everything else") };
  });
  expect(order.list).toBeGreaterThan(-1);
  expect(order.list).toBeLessThan(order.rest);
});
