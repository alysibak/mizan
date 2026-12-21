/**
 * Real screenshots of Mizan's home page, one per language, for the pictures
 * on /phone: each picture there is one of these inside a drawn phone, with
 * that browser's bars and menus drawn on top (see
 * src/components/public/PhonePictures.tsx). The output is committed, so
 * builds never need this; rerun it after the home page changes, against a
 * running production build:
 *   npm run build && npm start          (in another terminal)
 *   node scripts/phone-screenshots.mjs  [http://localhost:3000]
 * Set CHROMIUM_PATH to use a Chromium other than Playwright's own.
 *
 * Writes public/phone/home-<lang>.webp: a phone, 390 × 844, taken at twice
 * the pixels and kept at 540 wide, enough for the largest picture on a
 * sharp screen.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import sharp from "sharp";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "public/phone");
const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
// As in src/i18n/config.ts.
const LOCALES = ["en", "ar", "ur", "bn", "id", "ms", "tr", "fr"];
// Steady prices, so nothing on the page depends on the day it was taken.
const PRICES = { currency: "USD", goldPricePerGram: 100, silverPricePerGram: 1.2, asOf: "2026-12-01T12:00:00.000Z", source: "screenshot" };

fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
try {
  for (const locale of LOCALES) {
    // A first visit, in the light theme, with nothing remembered, from a
    // browser set to the page's language (else the page offers another).
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
      colorScheme: "light",
      reducedMotion: "reduce",
      locale,
    });
    const page = await context.newPage();
    await page.route("**/api/metals?*", (route) => route.fulfill({ json: PRICES }));
    await page.goto(`${base}${locale === "en" ? "/" : `/${locale}`}`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    const png = await page.screenshot();
    const file = path.join(out, `home-${locale}.webp`);
    await sharp(png).resize({ width: 540 }).webp({ quality: 72, effort: 6 }).toFile(file);
    console.log(`${path.relative(root, file)}  ${Math.round(fs.statSync(file).size / 1024)} KB`);
    await context.close();
  }
} finally {
  await browser.close();
}
