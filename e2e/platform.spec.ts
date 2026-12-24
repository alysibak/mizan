import { test, expect } from "@playwright/test";
import urWords from "../src/i18n/messages/ur";
import { TROUBLE } from "../src/i18n/trouble-words";
import { registerWithNothing, uniqueEmail, untilInteractive } from "./helpers";

test("security headers and cross-site write refusal", async ({ request }) => {
  const res = await request.get("/login");
  const headers = res.headers();
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["strict-transport-security"]).toContain("max-age=");

  const crossSite = await request.post("/api/auth/login", {
    headers: { "Sec-Fetch-Site": "cross-site" },
    data: {},
  });
  expect(crossSite.status()).toBe(403);
});

test("an old sign-in is cleared on the way to login; a link to that address signs nobody out", async ({ page }) => {
  await registerWithNothing(page, uniqueEmail("stale"));
  await page.goto("/api/auth/clear-stale");
  await page.waitForURL("**/dashboard");
  expect((await page.request.get("/api/settings")).status()).toBe(200);

  // A session that ended on the server: the cookie is still here, and goes.
  const context = page.context();
  const session = (await context.cookies()).find((c) => c.name === "mizan_session")!;
  await context.addCookies([{ ...session, value: "no-longer-there" }]);
  await page.goto("/dashboard");
  await page.waitForURL("**/login");
  expect((await context.cookies()).some((c) => c.name === "mizan_session")).toBe(false);
});

test("signed out elsewhere with a page still open, the next tap leads to signing in", async ({ page }) => {
  await registerWithNothing(page, uniqueEmail("elsewhere"));
  const context = page.context();
  const session = (await context.cookies()).find((c) => c.name === "mizan_session")!;
  // As when the password is changed on another phone: this one's cookie is still here, and opens nothing.
  const signOutElsewhere = () => context.addCookies([{ ...session, value: "no-longer-there" }]);
  for (const name of ["What I own", "Give", "Home"]) {
    await context.addCookies([session]);
    await page.goto("/settings");
    await untilInteractive(page, "nav a");
    await signOutElsewhere();
    await page.getByRole("link", { name, exact: true }).first().click();
    await page.waitForURL("**/login");
    await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
    expect((await context.cookies()).some((c) => c.name === "mizan_session")).toBe(false);
  }
});

test("installable: manifest, icons, service worker, offline page", async ({ page, request }) => {
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest.display).toBe("standalone");
  expect(manifest.icons.some((i: { purpose: string }) => i.purpose === "maskable")).toBe(true);
  for (const icon of ["/icons/icon-192.png", "/icons/maskable-512.png", "/icons/apple-touch-icon.png"]) {
    expect((await request.get(icon)).status()).toBe(200);
  }
  expect(await (await request.get("/offline")).text()).toContain("You are offline");

  // Added from an Urdu page, the home-screen app opens in Urdu, without an
  // account, with its shortcuts in Urdu.
  expect(manifest.start_url).toBe("/");
  const urdu = await (await request.get("/ur/manifest.webmanifest")).json();
  expect(urdu).toMatchObject({ id: "/", start_url: "/ur", lang: "ur", dir: "rtl" });
  expect(urdu.shortcuts[0]).toMatchObject({ short_name: "یہاں سے شروع کریں", url: "/ur/guide" });
  await page.goto("/ur");
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", "/ur/manifest.webmanifest");

  await page.goto("/login");
  const active = await page.evaluate(async () => {
    const reg = await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<null>((r) => setTimeout(() => r(null), 10_000)),
    ]);
    return Boolean(reg && reg.active);
  });
  expect(active).toBe(true);
});

test("a page that is not there says so in the reader's language, and leads home", async ({ page }) => {
  const heading = page.getByRole("heading", { level: 1 });
  expect((await page.goto("/ur/no-such-page"))?.status()).toBe(404);
  await expect(heading).toHaveText(TROUBLE.ur.missing);
  await expect(page.locator("main")).toHaveCSS("direction", "rtl");
  await expect(page.getByRole("link", { name: TROUBLE.ur.guide })).toHaveAttribute("href", "/ur/guide");

  // No language in the address: the one last read here.
  await page.goto("/fr");
  await expect
    .poll(async () => (await page.context().cookies()).find((c) => c.name === "mizan-lang")?.value)
    .toBe("fr");
  await page.goto("/no-such-page");
  await expect(heading).toHaveText(TROUBLE.fr.missing);
  await page.getByRole("link", { name: TROUBLE.fr.home }).click();
  await page.waitForURL("**/fr");
});

test("signed in, a page that is not there leads back to the account", async ({ page }) => {
  await registerWithNothing(page, uniqueEmail("lost"));
  await page.goto("/no-such-page");
  await page.getByRole("link", { name: TROUBLE.en.account }).click();
  await page.waitForURL("**/dashboard");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test.describe("on a weak signal", () => {
  // The service worker's own fetches cannot be stopped from here, and it keeps scripts.
  test.use({ serviceWorkers: "block" });

  test("offline, Try again opens the page that was asked for", async ({ page, request }) => {
    // What the service worker answers with when a page cannot be fetched.
    const body = await (await request.get("/offline")).text();
    await page.route("**/ur/phone", (route) => route.fulfill({ contentType: "text/html; charset=utf-8", body }));
    await page.goto("/ur/phone");
    const heading = page.getByRole("heading", { level: 1 });
    await expect(heading).toHaveText(TROUBLE.ur.offline);
    await expect(page.getByRole("link", { name: TROUBLE.ur.home })).toHaveAttribute("href", "/ur");

    await page.unroute("**/ur/phone");
    await page.getByRole("link", { name: TROUBLE.ur.again }).click();
    await expect(heading).toHaveText(urWords.phone.title);
  });

  test("a page whose scripts were lost on the way opens with Try again", async ({ page }) => {
    await page.goto("/what-counts");
    await page.route("**/_next/static/chunks/**", (route) => route.abort());
    await page.getByRole("button", { name: "Menu" }).click();
    await page.getByRole("dialog", { name: "Menu" }).getByRole("link", { name: "Crops and animals" }).click();
    const heading = page.getByRole("heading", { level: 1 });
    await expect(heading).toHaveText(TROUBLE.en.broken);

    await page.unroute("**/_next/static/chunks/**");
    await page.getByRole("link", { name: "Try again" }).click();
    await expect(heading).toHaveText("Zakat on crops and animals");
  });
});

test.describe("dark mode", () => {
  test.use({ colorScheme: "dark" });

  test("follows the system and keeps text readable", async ({ page }) => {
    await page.goto("/login");
    const colors = await page.evaluate(() => {
      const body = getComputedStyle(document.body);
      const heading = getComputedStyle(document.querySelector("h1")!);
      return { bg: body.backgroundColor, text: heading.color };
    });
    // The dark page and its ink, as the colour tokens set them.
    expect(colors.bg).toBe("rgb(13, 21, 18)");
    expect(colors.text).toBe("rgb(234, 230, 220)");
  });
});
