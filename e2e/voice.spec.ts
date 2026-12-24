import { expect, test, type Page } from "@playwright/test";
import en from "../src/i18n/messages/en";
import ur from "../src/i18n/messages/ur";
import { registerWithNothing, uniqueEmail, untilInteractive } from "./helpers";

/**
 * A test browser has no speech service, so what is "heard" is set by the
 * test: `window.__say` before the tap. Each start records the language asked
 * for.
 */
async function fakeSpeech(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    class FakeRecognition {
      lang = "";
      interimResults = true;
      continuous = true;
      maxAlternatives = 1;
      onresult: ((e: unknown) => void) | null = null;
      onerror: ((e: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      start() {
        w.__speechLang = this.lang;
        const said = w.__say as string | undefined;
        setTimeout(() => {
          if (said) this.onresult?.({ results: [[{ transcript: said }]] });
          else this.onerror?.({ error: "no-speech" });
          this.onend?.();
        }, 50);
      }
      stop() {}
      abort() {}
    }
    w.SpeechRecognition = FakeRecognition;
    w.webkitSpeechRecognition = FakeRecognition;
  });
}

const say = (page: Page, words: string | null) =>
  page.evaluate((said) => {
    (window as unknown as Record<string, unknown>).__say = said ?? undefined;
  }, words);

test("an amount can be said instead of typed, in the page's language, and what was heard is shown", async ({
  page,
}) => {
  await fakeSpeech(page);
  await page.goto("/ur/guide");
  await page.getByRole("button", { name: ur.calc.fields.cash.label }).click();
  await page.getByRole("button", { name: ur.guide.next }).click();
  await untilInteractive(page, "#guide-cash");
  const mic = page.getByRole("button", { name: ur.common.voice.speak });
  await expect(mic).toBeVisible();

  await say(page, "ڈیڑھ لاکھ");
  await mic.click();
  await expect(page.locator("#guide-cash")).toHaveValue("150000");
  await expect(page.getByText("سنا: «ڈیڑھ لاکھ»")).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as Record<string, unknown>).__speechLang)).toBe("ur-PK");

  // Nothing heard: the box is left as it was, with a word on what to do.
  await say(page, null);
  await mic.click();
  await expect(page.getByText(ur.common.voice.notHeard)).toBeVisible();
  await expect(page.locator("#guide-cash")).toHaveValue("150000");
});

test("the site itself lets its pages use the microphone, and nothing else it does not need", async ({ page }) => {
  await page.goto("/guide");
  // The other tests here stand in for the browser's listening, so they pass even
  // if the page's own Permissions-Policy header turns the microphone off.
  const allowed = await page.evaluate(() => {
    const policy = (document as unknown as { featurePolicy: { allowsFeature(name: string): boolean } }).featurePolicy;
    return ["microphone", "camera", "geolocation"].filter((name) => policy.allowsFeature(name));
  });
  expect(allowed).toEqual(["microphone"]);
});

test("in the guide, a lakh said in English goes in the box, said back in words", async ({ page }) => {
  await fakeSpeech(page);
  await page.goto("/guide");
  for (const kind of ["Money in the bank"]) {
    await page.getByRole("button", { name: kind }).click();
  }
  await page.getByRole("button", { name: "Next" }).click();
  await untilInteractive(page, "#guide-bank");
  await say(page, "two lakh fifty thousand");
  await page.getByRole("button", { name: en.common.voice.speak }).click();
  await expect(page.locator("#guide-bank")).toHaveValue("250000");
  await expect(page.getByText("Heard “two lakh fifty thousand”")).toBeVisible();
});

test("what was given can be said too", async ({ page }) => {
  await fakeSpeech(page);
  await registerWithNothing(page, uniqueEmail("voice-give"));
  await page.goto("/giving/new");
  await untilInteractive(page, "#amount");
  await say(page, "fifteen hundred");
  await page.getByRole("button", { name: en.common.voice.speak }).click();
  await expect(page.locator("#amount")).toHaveValue("1500");
  await expect(page.getByText("Heard “fifteen hundred”")).toBeVisible();
});

test("without speech recognition there is no microphone", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    delete w.SpeechRecognition;
    delete w.webkitSpeechRecognition;
  });
  await page.goto("/guide");
  await page.getByRole("button", { name: en.calc.fields.cash.label }).click();
  await page.getByRole("button", { name: en.guide.next }).click();
  await untilInteractive(page, "#guide-cash");
  await expect(page.getByRole("button", { name: en.common.voice.speak })).toHaveCount(0);
});
