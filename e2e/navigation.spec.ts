import { test, expect } from "@playwright/test";
import { daysAgo, registerAndSetUp, uniqueEmail, untilInteractive } from "./helpers";

// A visitor never has to scroll to the footer to find their way: the menu is
// at the top of every page, a returning visitor is offered what they started,
// and every tool ends with where to go next.

test("the menu at the top opens everything, grouped by what you want to do", async ({ page }) => {
  await page.goto("/shop");
  await page.getByRole("button", { name: "Menu" }).click();
  const menu = page.getByRole("dialog", { name: "Menu" });
  await expect(menu).toBeVisible();
  for (const group of ["Work out my zakat", "Give it", "Learn"]) {
    await expect(menu.getByRole("heading", { name: group })).toBeVisible();
  }
  await menu.getByRole("link", { name: "Crops and animals" }).click();
  await page.waitForURL("**/farm");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // Escape closes it without going anywhere.
  await page.getByRole("button", { name: "Menu" }).click();
  await expect(page.getByRole("dialog", { name: "Menu" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("the menu speaks the page's language", async ({ page }) => {
  await page.goto("/ur");
  await page.getByRole("button", { name: "مینو" }).click();
  const menu = page.getByRole("dialog", { name: "مینو" });
  await expect(menu.getByRole("heading", { name: "اپنی زکوٰۃ نکالیں" })).toBeVisible();
  await expect(menu.getByRole("link", { name: "سوال پوچھیں" })).toHaveAttribute("href", "/ur/ask");
});

test("the top bar stays in view on a long page", async ({ page }) => {
  await page.goto("/sadaqah");
  await page.mouse.wheel(0, 3000);
  await expect(page.getByRole("button", { name: "Menu" })).toBeInViewport();
});

test("someone coming back is welcomed with their answer, not asked to start again", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Pick up where you left off" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeHidden();
  await expect(page.getByRole("link", { name: /Start: work out my zakat/ })).toBeVisible();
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
        given: "200",
      }),
    );
    localStorage.setItem("mizan-fasts-v1", JSON.stringify({ owed: "4", madeUp: 1 }));
  });
  await page.reload();
  // Their answer first, and no door for someone new.
  const welcome = page.getByRole("region", { name: "Welcome back" });
  await expect(welcome.getByText("Your zakat this year")).toBeVisible();
  await expect(welcome.getByText(/^US\$500(\.00)?$/)).toBeVisible();
  await expect(welcome.getByText("Still to give: US$300")).toBeVisible();
  await expect(page.getByRole("link", { name: /Start: work out my zakat/ })).toBeHidden();
  // The other things kept, in the same words as My zakat, below it.
  const back = page.getByRole("region", { name: "Pick up where you left off" });
  await expect(back.getByText("3 fasts to make up")).toBeVisible();
  await expect(back.getByText(/Your zakat is/)).toHaveCount(0);
  // One tap to the answer itself, with nothing to fill in again.
  await welcome.getByRole("link", { name: /See my answer/ }).click();
  await expect(page.getByRole("heading", { name: /Your zakat this year/ })).toBeVisible();
  await expect(page).toHaveURL(/\/guide$/);
});

test("someone coming back in Urdu finds their other kept tools in Urdu", async ({ page }) => {
  await page.goto("/ur");
  await page.evaluate(() => {
    localStorage.setItem("mizan-fasts-v1", JSON.stringify({ owed: "4", madeUp: 1 }));
    localStorage.setItem("mizan-family-v1", JSON.stringify({ members: [{ id: "me-0", who: "me" }, { id: "spouse-1", who: "spouse" }] }));
    localStorage.setItem("mizan-debts-v1", JSON.stringify({ notes: [{ id: "d1", kind: "lent", who: "Ali", amount: "500" }] }));
  });
  await page.reload();
  const back = page.getByRole("region", { name: "جہاں چھوڑا تھا وہیں سے جاری رکھیں" });
  await expect(back.getByRole("link", { name: /^چھوٹے ہوئے روزے/ })).toHaveAttribute("href", "/ur/fasts");
  await expect(back.getByRole("link", { name: /^آپ کا گھرانہ/ })).toHaveAttribute("href", "/ur/family");
  // Money lent and borrowed reads in Urdu too, so nothing says "in English".
  await expect(back.getByRole("link", { name: /^دیا اور لیا ہوا قرض/ })).toHaveAttribute("href", "/ur/debts");
  await expect(back.getByText("انگریزی میں")).toHaveCount(0);
});

test("the guide keeps someone's place: the logo mid-way, then Carry on, opens the same question", async ({
  page,
}) => {
  await page.route("**/api/metals?*", (route) =>
    route.fulfill({ json: { currency: "USD", goldPricePerGram: 100, silverPricePerGram: 1.2, source: "test" } }),
  );
  await page.goto("/guide");
  await page.getByRole("button", { name: "Cash in hand" }).click();
  await page.getByRole("button", { name: "Money in the bank" }).click();
  await page.getByRole("button", { name: "Next" }).click();
  await page.locator("#guide-cash").fill("2000");
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.locator("#guide-bank")).toBeVisible();

  // Off to the home page by the logo, part way through.
  await page.getByRole("link", { name: "Mizan", exact: true }).click();
  await page.waitForURL((url) => url.pathname === "/");
  const welcome = page.getByRole("region", { name: "Welcome back" });
  await expect(welcome.getByText("You stopped at step 3 of 4.")).toBeVisible();
  await expect(welcome.getByText("How much is in your bank accounts?")).toBeVisible();
  await expect(page.getByRole("link", { name: /Start: work out my zakat/ })).toBeHidden();
  await welcome.getByRole("link", { name: /Carry on/ }).click();

  // The same question, the earlier answer kept behind it.
  await expect(page.getByRole("heading", { name: "How much is in your bank accounts?" })).toBeVisible();
  await expect(page.getByText("Step 3 of 4")).toBeVisible();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.locator("#guide-cash")).toHaveValue("2000");
  await page.getByRole("button", { name: "Next" }).click();
  await page.locator("#guide-bank").fill("18000");
  const show = page.getByRole("button", { name: "Show my zakat" });
  while (!(await show.isVisible())) await page.getByRole("button", { name: "Next" }).click();
  await show.click();
  await expect(page.getByRole("heading", { name: /Your zakat this year \S*500/ })).toBeVisible();

  // Home again: the answer, a tap away; a reload of the guide opens it too.
  await page.getByRole("link", { name: "Mizan", exact: true }).click();
  await page.waitForURL((url) => url.pathname === "/");
  await expect(welcome.getByText(/^US\$500(\.00)?$/)).toBeVisible();
  await welcome.getByRole("link", { name: "Change my answers" }).click();
  await expect(page.locator("#guide-cash")).toHaveValue("2000");
  await page.reload();
  await expect(page.locator("#guide-cash")).toHaveValue("2000");
});

test("not you? start again: on a shared phone, the next person starts from the beginning", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => {
    localStorage.setItem(
      "mizan-calculator-v1",
      JSON.stringify({
        v: 1,
        currency: "GBP",
        decimal: ".",
        goldPrice: "80",
        silverPrice: "1",
        pricesAsOf: "2026-10-19T10:00:00.000Z",
        amounts: { cash: "9000" },
        byWeight: {},
        grams: {},
        purity: {},
        portions: {},
        debts: "",
        standard: "silver",
        basis: "lunar",
        jewelleryCounted: false,
        given: "50",
      }),
    );
    localStorage.setItem(
      "mizan-guide-v1",
      JSON.stringify({ at: "result", n: 4, total: 3, have: ["cash"], also: [], guessed: [] }),
    );
  });
  await page.reload();
  const welcome = page.getByRole("region", { name: "Welcome back" });
  const again = welcome.getByRole("button", { name: "Not you? Start again" });

  // Asked first: saying no keeps everything.
  page.once("dialog", (dialog) => void dialog.dismiss());
  await again.click();
  await expect(welcome.getByText("Your zakat this year")).toBeVisible();

  page.once("dialog", (dialog) => {
    expect(dialog.message()).toBe("Clear everything you entered?");
    void dialog.accept();
  });
  await again.click();
  await page.waitForURL("**/guide?start");
  await expect(page.getByRole("heading", { name: "Before you start, have these near you" })).toBeVisible();
  const kept = await page.evaluate(() => ({
    draft: JSON.parse(localStorage.getItem("mizan-calculator-v1") ?? "null"),
    guide: JSON.parse(localStorage.getItem("mizan-guide-v1") ?? "null"),
  }));
  // The figures and what was given go; the money and today's prices stay.
  expect(kept.draft.amounts).toEqual({});
  expect(kept.draft.given).toBe("");
  expect(kept.draft.currency).toBe("GBP");
  expect(kept.draft.goldPrice).toBe("80");
  expect(kept.guide === null || kept.guide.at === "have").toBe(true);
  await page.getByRole("button", { name: "I’m ready" }).click();
  await expect(page.getByRole("heading", { name: "What do you have?" })).toBeVisible();

  // Home is for someone new again.
  await page.goto("/");
  await expect(page.getByRole("link", { name: /Start: work out my zakat/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeHidden();
});

test("not you? the next person does not read who was given what, and nobody loses it by accident", async ({ page }) => {
  const kept = () =>
    page.evaluate(() => ({
      my: localStorage.getItem("mizan-my-v1"),
      debts: localStorage.getItem("mizan-debts-v1"),
      figures: JSON.parse(localStorage.getItem("mizan-calculator-v1") ?? "null")?.amounts,
      currency: localStorage.getItem("mizan-visitor-currency"),
    }));
  const usedBySomeone = async () => {
    await page.goto("/");
    await page.evaluate(() => {
      const day = new Date(Date.now() - 5 * 86_400_000).toISOString().slice(0, 10);
      localStorage.setItem("mizan-visitor-currency", "GBP");
      localStorage.setItem(
        "mizan-calculator-v1",
        JSON.stringify({
          v: 1,
          currency: "GBP",
          decimal: ".",
          goldPrice: "80",
          silverPrice: "1",
          pricesAsOf: new Date().toISOString(),
          amounts: { cash: "9000" },
          byWeight: {},
          grams: {},
          purity: {},
          portions: {},
          debts: "",
          standard: "silver",
          basis: "lunar",
          jewelleryCounted: false,
          given: "",
        }),
      );
      localStorage.setItem(
        "mizan-my-v1",
        JSON.stringify({
          zakatDay: { month: 9, day: 1 },
          payments: [{ id: "p1", day, amount: 200, to: "Ahmed next door" }],
          history: [],
        }),
      );
      localStorage.setItem(
        "mizan-debts-v1",
        JSON.stringify({
          notes: [{ id: "d1", kind: "lent", who: "Bilal", amount: "50", paid: "", due: "", made: day, status: "open" }],
        }),
      );
    });
    await page.goto("/my");
    await expect(page.getByText(/Ahmed next door/)).toBeVisible();
    await page.goto("/");
  };
  /** Tap the button and answer each question it asks, in order. */
  const startAgain = async (...answers: boolean[]) => {
    const asked: string[] = [];
    page.removeAllListeners("dialog");
    page.on("dialog", (d) => {
      asked.push(d.message());
      void (answers[asked.length - 1] ? d.accept() : d.dismiss());
    });
    await page.getByRole("button", { name: "Not you? Start again" }).click();
    await page.waitForURL("**/guide?start");
    return asked;
  };

  // The figures go; the record of what was given is asked about, and kept on "Cancel".
  await usedBySomeone();
  const before = await kept();
  expect(await startAgain(true, false)).toEqual([
    "Clear everything you entered?",
    "Delete My zakat too? The zakat day, what was given, past years and debts will be gone from this phone for good.",
  ]);
  expect(await kept()).toEqual({ ...before, figures: {} });

  // On "OK" it goes too, and My zakat is as new. The currency stays.
  await usedBySomeone();
  await startAgain(true, true);
  expect(await kept()).toEqual({ my: null, debts: null, figures: {}, currency: "GBP" });
  await page.goto("/my");
  await expect(page.getByRole("heading", { name: "Your zakat year, in one place" })).toBeVisible();
  await expect(page.getByText(/Ahmed next door/)).toHaveCount(0);
});

test("the guide asks what they have, and points to the pages for the rest", async ({ page }) => {
  await page.route("**/api/metals?*", (route) =>
    route.fulfill({ json: { currency: "USD", goldPricePerGram: 100, silverPricePerGram: 1.2, source: "test" } }),
  );
  await page.goto("/guide");
  await page.getByRole("button", { name: "Money in the bank" }).click();
  await page.getByRole("button", { name: "A shop" }).click();
  await page.getByRole("button", { name: "Years I did not pay" }).click();
  await expect(page.getByRole("button", { name: "A shop" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Next" }).click();
  await page.fill("#guide-bank", "10000");
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Show my zakat" }).click();
  await expect(page.getByRole("heading", { name: /Your zakat this year/ })).toBeVisible();
  await page.getByRole("link", { name: /Catch up on the years you did not pay/ }).click();
  await page.waitForURL("**/missed-years");
});

test("a tool ends with where to go next, straight under it", async ({ page }) => {
  await page.goto("/farm");
  const next = page.getByRole("navigation", { name: "What next?" });
  await expect(next.getByRole("link")).toHaveCount(2);
  await next.getByRole("link", { name: /Where to give it/ }).click();
  await page.waitForURL("**/give");
});

test("the menu's search box leads straight to the answers", async ({ page }) => {
  await page.goto("/farm");
  await page.getByRole("button", { name: "Menu" }).click();
  const menu = page.getByRole("dialog", { name: "Menu" });
  await menu.getByLabel("What do you want to know?").fill("gold");
  await menu.getByLabel("What do you want to know?").press("Enter");
  await page.waitForURL("**/ask?q=gold");
  await expect(page.locator("#ask-q")).toHaveValue("gold");
  await expect(page.getByRole("heading", { name: "Answers" })).toBeVisible();
});

test("a near zakat day is announced on every page until dismissed", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2027-02-01T10:00:00"));
  await page.goto("/what-counts");
  await expect(page.getByText("Your zakat day is in")).toHaveCount(0);
  await page.evaluate(() => localStorage.setItem("mizan-my-v1", JSON.stringify({ zakatDay: { month: 9, day: 1 } })));
  await page.reload();
  await expect(page.getByText("Your zakat day is in 7 days.")).toBeVisible();
  await page.getByRole("link", { name: "Open My zakat" }).click();
  await page.waitForURL("**/my");
  await expect(page.getByText("Your zakat day is in 7 days.")).toHaveCount(0);
  await page.goto("/what-counts");
  await page.getByRole("button", { name: "Hide until next year" }).click();
  await expect(page.getByText("Your zakat day is in")).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("Your zakat day is in")).toHaveCount(0);
});

test("on the zakat day the announcement goes once that year is closed, not an older one", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2027-02-08T10:00:00"));
  await page.goto("/what-counts");
  const closedToday = (hijriYear: number) =>
    page.evaluate((year) => {
      const history = [{ hijriYear: year, currency: "USD", due: 250, given: 250, closed: "2027-02-08" }];
      localStorage.setItem("mizan-my-v1", JSON.stringify({ zakatDay: { month: 9, day: 1 }, history }));
    }, hijriYear);

  // Last year's, put in the record late: today's is still to be given.
  await closedToday(1447);
  await page.reload();
  await expect(page.getByText("Today is your zakat day.")).toBeVisible();

  await closedToday(1448);
  await page.reload();
  await untilInteractive(page, "button");
  await expect(page.getByText("Today is your zakat day.")).toHaveCount(0);
});

test("signed in, Mizan knows you: the logo keeps you in your account, and the home page greets you", async ({ page }) => {
  // Google is off on this server: no button that could not work.
  await page.goto("/register");
  await expect(page.getByRole("link", { name: "Continue with Google" })).toHaveCount(0);

  await registerAndSetUp(page, { email: uniqueEmail("logo"), hawlStart: daysAgo(30), amount: "1000" });
  // In the account, the logo is the account's home.
  await page.goto("/giving");
  await page.getByRole("link", { name: "Mizan", exact: true }).filter({ visible: true }).first().click();
  await page.waitForURL("**/dashboard");

  // The home page greets them, with their account as the big button instead
  // of the door for someone new; the guide is still offered.
  await page.goto("/");
  const welcome = page.getByRole("region", { name: "Welcome back" });
  await expect(welcome.getByRole("link", { name: "Start: work out my zakat" })).toBeVisible();
  await expect(page.locator(".first-visit").first()).toBeHidden();
  await welcome.getByRole("link", { name: "My account" }).click();
  await page.waitForURL("**/dashboard");

  // From a public page, the logo leads to that greeting.
  await page.goto("/guide");
  await page.getByRole("banner").getByRole("link", { name: "Mizan", exact: true }).click();
  await page.waitForURL((url) => url.pathname === "/");
  await expect(page.getByRole("region", { name: "Welcome back" }).getByRole("link", { name: "My account" })).toBeVisible();
});

test("the menu starts with working out zakat; signed in, it leaves out the record kept on a phone alone", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("banner").getByRole("button", { name: "Menu" }).click();
  const menu = page.getByRole("dialog", { name: "Menu" });
  await expect(menu.getByRole("link").first()).toHaveText("Find out if I have to pay");
  await expect(menu.getByRole("link", { name: "My zakat" })).toBeVisible();

  await registerAndSetUp(page, { email: uniqueEmail("menu"), hawlStart: daysAgo(30), amount: "5000" });
  await page.locator("button[aria-haspopup=dialog]:visible").first().click();
  const signedIn = page.getByRole("dialog", { name: "Menu" });
  await expect(signedIn.getByRole("link", { name: "Find out if I have to pay" })).toBeVisible();
  await expect(signedIn.getByRole("link", { name: "My zakat" })).toHaveCount(0);
  await expect(signedIn.getByRole("link", { name: "Move to a new phone" })).toHaveCount(0);
});
