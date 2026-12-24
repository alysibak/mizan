import { test, expect } from "@playwright/test";
import frApp from "../src/i18n/app/fr";
import urApp from "../src/i18n/app/ur";
import { EMAILS } from "../src/i18n/emails";
import {
  CRON_SECRET,
  PASSWORD,
  asNewVisitor,
  confirmEmail,
  daysAgo,
  emailsTo,
  linkInEmail,
  registerAndSetUp,
  uniqueEmail,
} from "./helpers";

// The test server sends email to a file (see playwright.config.ts), so each
// link can be followed the way a person would from their inbox.

test("confirm an address, get a hawl reminder once, and reset a password by link", async ({
  page,
  request,
}) => {
  const email = uniqueEmail("mail");
  // A lunar year is about 354 days, so this hawl ends in about four days.
  await registerAndSetUp(page, { email, hawlStart: daysAgo(350), amount: "20000" });

  await test.step("confirm the address: a tap confirms, opening the link does not", async () => {
    await page.goto("/settings#account");
    await page.getByRole("button", { name: "Send a confirmation link" }).click();
    await expect(page.getByText("Sent. Open the link")).toBeVisible();
    const link = linkInEmail(email, "Confirm your email for Mizan")!;
    expect(link).toContain("http://localhost:3210/confirm-email?token=");
    // A mail scanner opens every link it is sent: that uses nothing up.
    expect((await request.get(link)).ok()).toBe(true);
    // A link sent before the page existed opens the page, still unused.
    await page.goto(link.replace("/confirm-email?", "/api/auth/verify-email?"));
    await expect(page).toHaveURL(/\/confirm-email\?token=/);
    await page.getByRole("button", { name: "Confirm my email" }).click();
    await expect(page.getByText("Your email is confirmed.")).toBeVisible();
    await page.goto(link);
    await expect(page.getByText("expired or was already used")).toBeVisible();
    await page.goto("/settings#account");
  });

  await test.step("a reminder goes out once, a week ahead", async () => {
    const toggle = page.getByRole("checkbox", { name: /Email me a week before my zakat day/ });
    await toggle.check();
    await expect(toggle).toBeChecked();
    await expect(toggle).toBeEnabled();

    expect((await request.get("/api/cron/reminders")).status()).toBe(404);
    const wrong = await request.get("/api/cron/reminders", {
      headers: { authorization: "Bearer nope" },
    });
    expect(wrong.status()).toBe(404);

    const auth = { headers: { authorization: `Bearer ${CRON_SECRET}` } };
    expect((await request.get("/api/cron/reminders", auth)).ok()).toBe(true);
    const reminders = () =>
      emailsTo(email).filter((m) => /^Your zakat year closes (in \d days|tomorrow)$/.test(m.subject));
    expect(reminders()).toHaveLength(1);
    expect(reminders()[0].text).toContain("http://localhost:3210/year");
    expect(reminders()[0].text).not.toMatch(/20,?000/);

    await request.get("/api/cron/reminders", auth);
    expect(reminders()).toHaveLength(1);
  });

  await test.step("reset the password from an emailed link", async () => {
    await page.context().clearCookies();
    await page.goto("/forgot");
    await page.fill("#link-email", email);
    await page.getByRole("button", { name: "Email me a link" }).click();
    await expect(page.getByText("a link is on its way")).toBeVisible();

    // The email is sent just after the response.
    await expect.poll(() => linkInEmail(email, "Reset your Mizan password")).toBeTruthy();
    const link = linkInEmail(email, "Reset your Mizan password")!;
    expect(link).toContain("http://localhost:3210/reset?token=");

    await page.goto(link);
    await page.fill("#newPassword", "a-brand-new-password");
    await page.fill("#confirmPassword", "a-brand-new-password");
    await page.getByRole("button", { name: "Set new password" }).click();
    await page.waitForURL(/\/dashboard/);

    await page.context().clearCookies();
    await page.goto(link);
    await expect(page.getByText("This link has expired or was already used.")).toBeVisible();

    await page.goto("/login");
    await page.fill("#email", email);
    await page.fill("#password", "a-brand-new-password");
    await page.click("button[type=submit]");
    await page.waitForURL(/\/dashboard/);
  });
});

test("a year that was never closed still has the next one's reminders", async ({ page, request }) => {
  const email = uniqueEmail("second");
  // Two lunar years are about 709 days: the first zakat day passed long ago,
  // with "Start the next year" never pressed, and the second is days away.
  await registerAndSetUp(page, { email, hawlStart: daysAgo(704), amount: "20000" });
  await confirmEmail(page, email);
  await page.goto("/settings#account");
  const toggle = page.getByRole("checkbox", { name: /Email me a week before my zakat day/ });
  await toggle.check();
  await expect(toggle).toBeEnabled();

  const auth = { headers: { authorization: `Bearer ${CRON_SECRET}` } };
  expect((await request.get("/api/cron/reminders", auth)).ok()).toBe(true);
  await request.get("/api/cron/reminders", auth);
  expect(emailsTo(email).filter((m) => /^Your zakat year closes in \d days$/.test(m.subject))).toHaveLength(1);

  // The calendar subscription has both days, the one still open and the next.
  const { url } = (await (await page.request.post("/api/account/calendar-feed")).json()) as { url: string };
  const feed = await (await request.get(url)).text();
  const days = [...feed.matchAll(/DTSTART;VALUE=DATE:(\d{8})/g)].map((m) => m[1]);
  const today = daysAgo(0).replace(/-/g, "");
  expect(days).toHaveLength(2);
  expect(days[0] < today).toBe(true);
  expect(days[1] > today).toBe(true);
});

test("every email is in the account's language, and so is its page on a phone new to Mizan", async ({
  page,
  request,
  browser,
}) => {
  const email = uniqueEmail("langue");
  const subjects = () => emailsTo(email).map((m) => m.subject);
  const readsUrdu = { name: "mizan-lang", value: "ur", url: "http://localhost:3210" };
  await registerAndSetUp(page, { email, hawlStart: daysAgo(350), amount: "20000" });

  // Chosen in Settings: that one, though this phone last read Mizan in Urdu.
  expect((await page.request.post("/api/settings/language", { data: { locale: "fr" } })).ok()).toBe(true);
  await page.context().addCookies([readsUrdu]);
  expect((await page.request.post("/api/account/email")).ok()).toBe(true);
  expect(subjects()).toEqual(["Confirmez votre e-mail pour Mizan"]);

  // Read on a phone that has never opened Mizan: French there too, and on to signing in.
  const inbox = await (await browser.newContext()).newPage();
  await inbox.goto(linkInEmail(email, "Confirmez votre e-mail pour Mizan")!);
  await expect(inbox).toHaveTitle(new RegExp(frApp.confirmEmail.title));
  await inbox.getByRole("button", { name: frApp.confirmEmail.button }).click();
  await expect(inbox.getByText(frApp.confirmEmail.done)).toBeVisible();
  await inbox.getByRole("link", { name: frApp.login.signIn }).click();
  await inbox.waitForURL("**/login");
  await expect(inbox.getByRole("heading", { name: frApp.login.title })).toBeVisible();
  await inbox.context().close();

  // The daily run has no device to go by.
  expect((await page.request.put("/api/account/email", { data: { reminders: true } })).ok()).toBe(true);
  await request.get("/api/cron/reminders", { headers: { authorization: `Bearer ${CRON_SECRET}` } });
  expect(subjects().at(-1)).toMatch(/^Votre année de zakat se termine (dans \d\sjours|demain)$/);

  // Asked for from someone else's phone, which reads English.
  await request.post("/api/auth/reset-request", {
    data: { email },
    headers: { "x-forwarded-for": "10.9.9.11", cookie: "mizan-lang=en" },
  });
  await expect.poll(() => subjects().at(-1)).toBe("Réinitialisez votre mot de passe Mizan");
  const another = await (await browser.newContext()).newPage();
  await another.goto(linkInEmail(email, "Réinitialisez votre mot de passe Mizan")!);
  await expect(another.getByRole("heading", { name: frApp.reset.title })).toBeVisible();
  await expect(another.getByText(frApp.reset.oneStep)).toBeVisible();
  await another.context().close();

  // An account that never had a language saved: this phone's.
  const older = uniqueEmail("older");
  await page.context().clearCookies();
  await asNewVisitor(page);
  const made = await page.request.post("/api/auth/register", {
    data: { name: "Amina Test", email: older, password: PASSWORD },
  });
  expect(made.ok()).toBe(true);
  await page.context().addCookies([readsUrdu]);
  expect((await page.request.post("/api/account/email")).ok()).toBe(true);
  expect(emailsTo(older).map((m) => m.subject)).toEqual([EMAILS.ur.verify.subject]);
});

test("reset requests look the same for unknown and unconfirmed addresses", async ({
  page,
  request,
}) => {
  const unknown = uniqueEmail("nobody");
  const res = await request.post("/api/auth/reset-request", {
    data: { email: unknown },
    headers: { "x-forwarded-for": "10.9.9.9" },
  });
  expect(res.status()).toBe(200);
  expect(await res.json()).toEqual({ ok: true });

  // An account whose address was never confirmed gets no link either: a typo
  // at sign-up must not hand the account to whoever owns that address.
  const unconfirmed = uniqueEmail("unconfirmed");
  await registerAndSetUp(page, { email: unconfirmed, hawlStart: daysAgo(30), amount: "100" });
  const again = await request.post("/api/auth/reset-request", {
    data: { email: unconfirmed },
    headers: { "x-forwarded-for": "10.9.9.10" },
  });
  expect(await again.json()).toEqual({ ok: true });
  await page.waitForTimeout(500);
  expect(emailsTo(unknown)).toHaveLength(0);
  expect(emailsTo(unconfirmed)).toHaveLength(0);
});

test("a confirmation link opened on another phone, signed out: one tap confirms, in that phone's language", async ({
  page,
  browser,
}) => {
  const email = uniqueEmail("elsewhere");
  await registerAndSetUp(page, { email, hawlStart: daysAgo(30), amount: "100" });
  await page.goto("/settings#account");
  await page.getByRole("button", { name: "Send a confirmation link" }).click();
  await expect(page.getByText("Sent. Open the link")).toBeVisible();
  const link = linkInEmail(email, "Confirm your email for Mizan")!;

  // The phone the email is read on has never signed in, and reads Mizan in Urdu.
  const phone = await browser.newContext();
  await phone.addCookies([{ name: "mizan-lang", value: "ur", url: "http://localhost:3210" }]);
  const other = await phone.newPage();
  await other.goto(link);
  const t = urApp.confirmEmail;
  await expect(other.getByRole("heading", { name: t.title })).toBeVisible();
  await other.getByRole("button", { name: t.button }).click();
  await expect(other.getByText(t.done)).toBeVisible();
  await expect(other.getByRole("link", { name: urApp.login.signIn })).toHaveAttribute("href", "/login");
  await phone.close();

  // Back on the first phone, Settings knows: email reminders can be turned on.
  await page.reload();
  await expect(page.getByRole("checkbox", { name: /Email me a week before my zakat day/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Send a confirmation link" })).toHaveCount(0);
});
