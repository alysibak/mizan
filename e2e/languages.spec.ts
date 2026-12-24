import { test, expect } from "@playwright/test";
import { DONATE_URL, calcCurrency, expectNoHorizontalScroll, expectUniqueIds, untilInteractive, watchConsole } from "./helpers";
import arWords from "../src/i18n/messages/ar";
import frWords from "../src/i18n/messages/fr";
import { fmt } from "../src/i18n/config";

const PRICES = {
  currency: "SAR",
  goldPricePerGram: 320,
  silverPricePerGram: 3.75,
  asOf: "2026-10-05T12:00:00.000Z",
  source: "test prices",
};

test("Arabic reads right to left and takes Arabic-Indic digits", async ({ page }) => {
  const errors = watchConsole(page);
  await page.route("**/api/metals?*", (route) => route.fulfill({ json: PRICES }));
  await page.goto("/ar/calculator");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("كم زكاتك هذا العام؟");

  await calcCurrency(page, "SAR");
  await expect(page.locator("#calc-silver-price")).toHaveValue("3.75");
  await page.fill("#calc-cash", "٥٠٠٠٠"); // 50,000 in Arabic-Indic digits
  await page.fill("#calc-bank", "١٠٠٠٠٠");
  // 150,000 × 2.5% = 3,750
  await expect(page.locator("#result")).toContainText("3,750");
  await expectNoHorizontalScroll(page);
  await expectUniqueIds(page);
  expect(errors).toEqual([]);
});

test("every language has its landing page and calculator, linked for search engines", async ({
  page,
  request,
}) => {
  for (const locale of ["ar", "ur", "bn", "id", "ms", "tr", "fr"]) {
    for (const path of [`/${locale}`, `/${locale}/calculator`]) {
      const res = await request.get(path);
      expect(res.status(), path).toBe(200);
    }
  }
  expect((await request.get("/xx/calculator")).status()).toBe(404);

  await page.goto("/calculator");
  const hreflang = await page
    .locator('link[rel="alternate"][hreflang]')
    .evaluateAll((els) => els.map((e) => e.getAttribute("hreflang")));
  expect(hreflang).toEqual(expect.arrayContaining(["en", "ar", "ur", "bn", "id", "ms", "tr", "fr", "x-default"]));

  // The footer's language links keep you on the same page.
  await page.getByRole("contentinfo").getByRole("link", { name: "Türkçe" }).click();
  await page.waitForURL("**/tr/calculator");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Bu yıl zekâtınız ne kadar?");
  for (const locale of ["ar", "ur", "bn", "id", "ms", "tr", "fr"]) {
    expect((await request.get(`/${locale}/guide`)).status(), locale).toBe(200);
    for (const page of ["who-can-receive", "what-counts", "sources", "zakat-al-fitr", "poster", "missed-years", "ask", "worksheet", "my", "give", "ramadan", "fasts", "sadaqah", "interest", "shop", "family", "quiz", "farm"]) {
      expect((await request.get(`/${locale}/${page}`)).status(), `${locale}/${page}`).toBe(200);
    }
  }
});

test("the header switches language in two taps, and the choice is offered back", async ({
  page,
}) => {
  await page.goto("/calculator");
  const header = page.getByRole("banner");
  await header.locator("summary", { hasText: "English" }).click();
  await header.getByRole("link", { name: "اردو" }).click();
  await page.waitForURL("**/ur/calculator");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("banner").getByText("یہ صفحہ اردو میں پڑھیں")).toHaveCount(0);

  // Landing on an English page later, the chosen language is one tap away.
  await page.goto("/nisab");
  const offer = page.getByRole("link", { name: "یہ صفحہ اردو میں پڑھیں" });
  await expect(offer).toBeVisible();
  await offer.click();
  await page.waitForURL("**/ur/nisab");

  // "Not now" puts it away.
  await page.goto("/what-counts");
  await page.getByRole("button", { name: "ابھی نہیں" }).click();
  await expect(page.getByRole("link", { name: "یہ صفحہ اردو میں پڑھیں" })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Do I pay zakat on…?");
  await expect(page.getByRole("link", { name: "یہ صفحہ اردو میں پڑھیں" })).toHaveCount(0);
});

test("nisab pages answer for every currency and lead into the calculator", async ({ page }) => {
  await page.route("**/api/metals?*", (route) =>
    route.fulfill({ json: { ...PRICES, currency: "EUR", goldPricePerGram: 80, silverPricePerGram: 0.9 } }),
  );
  await page.goto("/nisab");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Nisab today");
  await page.getByRole("link", { name: "Euro" }).first().click();
  await page.waitForURL("**/nisab/eur");
  // Live figures when the price sources answer, a clear notice when not.
  await expect(
    page.getByText("Silver nisab · 595 g").or(page.getByText("Live prices are unavailable")),
  ).toBeVisible();

  await page.getByRole("link", { name: "Calculate your zakat in EUR" }).click();
  await page.waitForURL(/\/calculator/);
  await expect(page.locator("#calc-currency")).toHaveValue("EUR");
  await expect(page.locator("#calc-silver-price")).toHaveValue("0.9");
  // The link's currency is applied once; a reload keeps the visitor's own choice.
  await expect(page).toHaveURL(/\/calculator$/);
  await calcCurrency(page, "GBP");
  await page.reload();
  await expect(page.locator("#calc-currency")).toHaveValue("GBP");

  const missing = await page.goto("/nisab/xyz");
  expect(missing?.status()).toBe(404);
});

test("the nisab page starts with the reader's own currency", async ({ request }) => {
  const own = { ar: "sar", ur: "pkr", bn: "bdt", id: "idr", ms: "myr", tr: "try", fr: "eur" };
  for (const [locale, code] of [["", "usd"], ...Object.entries(own)]) {
    const html = await (await request.get(`${locale && `/${locale}`}/nisab`)).text();
    expect(html.match(/<tbody.*?\/nisab\/([a-z]{3})"/s)?.[1], locale || "en").toBe(code);
  }
});

test("Zakat al-Fitr in Urdu, with the household total", async ({ page }) => {
  await page.goto("/ur/zakat-al-fitr");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("صدقۂ فطر کیلکولیٹر");
  await page.locator("#tool-currency").selectOption("PKR");
  await page.locator("#people").fill("5");
  await page.locator("#perPerson").fill("300");
  await expect(page.getByText("ادا کرنے والا صدقۂ فطر")).toBeVisible();
  await expect(page.locator("[aria-live=polite]").filter({ hasText: "1,500" })).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test("pages read themselves aloud where the device has a voice for the language", async ({ page }) => {
  // A device with an Urdu voice only.
  await page.addInitScript(() => {
    class FakeUtterance {
      text: string;
      voice: unknown = null;
      lang = "";
      rate = 1;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(text: string) {
        this.text = text;
      }
    }
    const synth = {
      speaking: false,
      getVoices: () => [{ lang: "ur-PK", name: "Urdu", default: false, localService: true, voiceURI: "ur" }],
      speak(u: FakeUtterance) {
        const w = window as unknown as { spoken?: string };
        w.spoken = `${w.spoken ?? ""} ${u.text}`.trim();
      },
      cancel() {},
      addEventListener() {},
      removeEventListener() {},
    };
    Object.defineProperty(window, "speechSynthesis", { value: synth, configurable: true });
    Object.defineProperty(window, "SpeechSynthesisUtterance", { value: FakeUtterance, configurable: true });
  });
  await page.goto("/ur/guide");
  const listen = page.getByRole("button", { name: "سنیں" }).first();
  await listen.click();
  await expect(page.getByRole("button", { name: "روکیں" }).first()).toBeVisible();
  const spoken = await page.evaluate(() => (window as unknown as { spoken: string }).spoken);
  expect(spoken).toContain("آپ کے پاس کیا ہے؟");

  // No French voice on this device: no button, rather than French read in Urdu.
  await page.goto("/fr/guide");
  await expect(page.getByRole("button", { name: "Écouter" })).toHaveCount(0);
});

test("Bengali readers get the beginner's pages in Bengali, with gold in bhori", async ({ page }) => {
  await page.goto("/bn/guide");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("চলুন একসাথে আপনার যাকাত হিসাব করি");
  await expect(page.locator("html")).toHaveAttribute("lang", "bn");
  await page.goto("/bn/worksheet");
  await expect(page.getByRole("article")).toContainText("1 ভরি = 11.66 গ্রাম।");
});

test("where to give it is in Urdu, from the calculator's answer, and the six questions tick off", async ({ page }) => {
  await page.route("**/api/metals?*", (route) => route.fulfill({ json: PRICES }));
  await page.goto("/ur/calculator");
  await calcCurrency(page, "SAR");
  await page.fill("#calc-cash", "40000");
  await page.getByRole("link", { name: "یہ کہاں دیں، اور ادارہ کیسے چنیں" }).click();
  await page.waitForURL("**/ur/give");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("اپنی زکوٰۃ کہاں دیں");
  const questions = page.getByRole("checkbox");
  await expect(questions).toHaveCount(6);
  await expect(page.getByText("6 میں سے 0 کے اچھے جواب ملے۔", { exact: false })).toBeVisible();
  for (const question of await questions.all()) await question.check();
  await expect(page.getByText("چھ کے چھ سوالوں کے اچھے جواب: آپ اطمینان سے دے سکتے ہیں۔")).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test("the Ramadan page is in Arabic: the plan night by night, and its calendar file in Arabic", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-10-11T10:00:00"));
  await page.goto("/ar/ramadan");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("عطاؤك في رمضان، في مكان واحد");
  await untilInteractive(page, "#nights-amount");
  await page.locator("#tool-currency").selectOption("USD");
  await page.locator("#nights-amount").fill("140");
  // Nights 21 to 29 of Ramadan 1448, twice as much on the five odd ones.
  const plan = page.getByRole("list", { name: "خطتك، ليلة بليلة" });
  await expect(plan.getByRole("listitem")).toHaveCount(9);
  await expect(plan.getByRole("listitem").first()).toContainText("ليلة 21");
  await expect(plan.getByRole("listitem").first()).toContainText("20");
  await expect(plan.getByRole("listitem").first()).toContainText("مساء");
  await expectNoHorizontalScroll(page);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "أضف تذكيرًا لكل ليلة" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("last-ten-nights.ics");
  const ics = Buffer.concat(await (await file.createReadStream()).toArray()).toString("utf8");
  expect(ics).toContain("SUMMARY:ليلة 21 من رمضان: أعطِ");
  expect(ics).toContain("DESCRIPTION:خطتك للعشر الأواخر من ميزان.");
  // The next steps stay in Arabic.
  await expect(page.getByRole("link", { name: "زكاة الفطر عن أهلي" }).last()).toHaveAttribute("href", "/ar/zakat-al-fitr");
  await expect(page.getByRole("link", { name: "ما فاتني من الصيام العام الماضي" })).toHaveAttribute("href", "/ar/fasts");
});

test("missed fasts are in Urdu: the count, the reminder file and the kaffarah", async ({ page }) => {
  await page.goto("/ur/fasts");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("میرے چھوٹے ہوئے روزے");
  await untilInteractive(page, "#fasts-owed");
  await page.getByRole("button", { name: "میں بیمار تھا یا سفر میں تھا" }).click();
  await expect(page.getByRole("status")).toContainText("ہر چھوٹے ہوئے دن کی قضا کریں");
  await page.locator("#fasts-owed").fill("5");
  await page.getByRole("button", { name: "میں نے ایک روزہ قضا کیا" }).click();
  await page.getByRole("button", { name: "میں نے ایک روزہ قضا کیا" }).click();
  await expect(page.getByText("3 روزے باقی · 2 قضا ہو گئے")).toBeVisible();
  await expectNoHorizontalScroll(page);
  // The reminder file speaks Urdu, alarm and all.
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "پیر اور جمعرات کو یاد دلائیں" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("make-up-fasts.ics");
  const ics = Buffer.concat(await (await file.createReadStream()).toArray()).toString("utf8");
  expect(ics).toContain("SUMMARY:ایک قضا روزہ رکھیں");
  expect(ics).toContain("DESCRIPTION:کل: ایک قضا روزہ رکھیں");
  expect(ics).not.toContain("Tomorrow");
  // Kaffarah: the days and the people counted the way Urdu says them.
  await page.getByRole("button", { name: "میں نے جان بوجھ کر روزہ توڑا" }).click();
  await page.locator("#fasts-kaffarah").fill("1");
  await expect(page.getByText(/لگاتار 60 دن روزے رکھیں/)).toContainText("نہ رکھ سکیں: 60 مسکینوں کو کھانا کھلائیں");
  await expect(page.getByRole("link", { name: "کہاں دیں" })).toHaveAttribute("href", "/ur/give");
});

test("sadaqah is in Arabic: today's deed, another, and every deed with its source", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-10-11T10:00:00"));
  await page.goto("/ar/sadaqah");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("صدقة تستطيع أن تقدّمها اليوم، بلا مال");
  await expect(page.getByRole("heading", { name: "قل كلمة طيبة" })).toBeVisible();
  await page.getByRole("button", { name: "أرني غيرها" }).click();
  await expect(page.getByRole("heading", { name: "أمِط الأذى عن الطريق" })).toBeVisible();
  await expect(page.getByText("أو هذه", { exact: true })).toBeVisible();
  const cards = page.locator("main ul").first();
  await expect(cards.getByRole("listitem")).toHaveCount(18);
  await cards.getByText("اغرس شجرة أو ازرع بذرة").click();
  await expect(cards.getByText("صحيح البخاري وصحيح مسلم، عن أنس بن مالك")).toBeVisible();
  // No grades until a scholar has checked them, and no English left on the page.
  await expect(page.getByText("لكلٍّ منها مصدره")).toBeVisible();
  await expect(page.getByText(/graded|Tap one/)).toHaveCount(0);
  await expectNoHorizontalScroll(page);
  await expect(page.getByRole("link", { name: "هل عليّ زكاة أيضًا؟" })).toHaveAttribute("href", "/ar/guide");
});

test("bank interest is in Turkish: separated, given away, and counted the Turkish way", async ({ page }) => {
  await page.goto("/tr/interest");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Bankam bana faiz ödedi. Şimdi ne olacak?");
  await untilInteractive(page, "#interest-balance");
  await page.locator("#tool-currency").selectOption("USD");
  await page.locator("#interest-balance").fill("10000");
  await page.locator("#interest-paid").fill("300");
  await expect(page.getByText("$300 tutarını elden çıkarın")).toBeVisible();
  await expect(page.getByText("zekâtınız değildir")).toBeVisible();
  await expect(page.getByText("bu hesaptan $10.000 değil, $9.700 sayın")).toBeVisible();
  // The top bar may show My zakat too; this is the helper's own link.
  const helper = page.getByRole("region", { name: "Onu paranızdan ayırın" });
  await expect(helper.getByRole("link", { name: "Zekâtım", exact: true })).toHaveAttribute("href", "/tr/my");
  await page.getByRole("checkbox", { name: "$300 tutarını elden çıkardım" }).check();
  await expect(page.getByText("Tamam. Zekâtım artık size bunu hatırlatmayacak.")).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test("the guide in Bengali asks about a shop and crops too, and points to their pages", async ({ page }) => {
  await page.route("**/api/metals?*", (route) => route.fulfill({ json: PRICES }));
  await page.goto("/bn/guide");
  await page.getByRole("button", { name: "ব্যাংকে জমা" }).click();
  await page.getByRole("button", { name: "দোকান" }).click();
  await page.getByRole("button", { name: "ফসল বা গবাদিপশু" }).click();
  await expect(page.getByRole("button", { name: "দোকান" })).toHaveAttribute("aria-pressed", "true");
  await expectNoHorizontalScroll(page);
  await page.getByRole("button", { name: "পরের ধাপ" }).click();
  await page.fill("#guide-bank", "10000");
  await page.getByRole("button", { name: "পরের ধাপ" }).click();
  await page.getByRole("button", { name: "আমার যাকাত দেখান" }).click();
  await expect(page.getByRole("heading", { name: /এ বছর আপনার যাকাত/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "আপনার জন্য আরও" })).toBeVisible();
  // The farm page is in Bengali too, so its link no longer says "in English".
  const farm = page.getByRole("link", { name: /^আপনার ফসল ও পশু, / });
  await expect(farm).toHaveAttribute("href", "/bn/farm");
  await expect(farm).not.toContainText("ইংরেজিতে");
  // The shop page is in Bengali, with the bank figure the guide was given.
  await page.getByRole("link", { name: "আপনার দোকান: মালপত্র, ক্যাশ, আর অন্যের কাছে পাওনা টাকা" }).click();
  await page.waitForURL("**/bn/shop");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("আপনার দোকানের যাকাত");
  await expect(page.locator("#shop-bank")).toHaveValue("10000");
});

test("the shop page is in Urdu: what counts in pictures, the shop's figures, and nisab in tola", async ({ page }) => {
  await page.route("**/api/metals?*", (route) =>
    route.fulfill({ json: { currency: "PKR", goldPricePerGram: 20000, silverPricePerGram: 250, source: "test prices" } }),
  );
  await page.goto("/ur/shop");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("آپ کی دکان کی زکوٰۃ");
  await expect(page.getByRole("list", { name: "شمار نہیں ہوتا" }).getByRole("listitem")).toHaveCount(5);
  await untilInteractive(page, "#shop-business");
  await page.locator("#tool-currency").selectOption("PKR");
  // Nisab where mosques announce it in tola: 52.5 tola of silver.
  await expect(page.getByText("چاندی (52.5 تولہ، 612.36 گرام)")).toBeVisible();
  await page.locator("#shop-business").fill("500000");
  await page.locator("#shop-debts").fill("100000");
  // 500,000 − 100,000 = 400,000, above nisab; 2.5% is 10,000.
  await expect(page.getByRole("heading", { name: /آپ کی زکوٰۃ: Rs\s10,000/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "میری زکوٰۃ میں محفوظ: جو دیں وہ لکھتے جائیں" })).toHaveAttribute("href", "/ur/my");
  // The family page is in Urdu too.
  await expect(page.getByRole("link", { name: "گھر کے باقی افراد کی زکوٰۃ", exact: true })).toHaveAttribute("href", "/ur/family");
  await expectNoHorizontalScroll(page);
});

test("the family page is in French: a card for each person, weighed alone, in French figures", async ({ page }) => {
  await page.route("**/api/metals?*", (route) =>
    route.fulfill({ json: { currency: "USD", goldPricePerGram: 100, silverPricePerGram: 1.2, source: "test prices" } }),
  );
  await page.goto("/fr/family");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("La zakat de votre famille, une personne à la fois");
  await untilInteractive(page, "#me-0-cash");
  await page.locator("#tool-currency").selectOption("USD");
  // Silver nisab: 595 g at 1.2 is 714 $US.
  await expect(page.getByText("Argent (595 g)")).toBeVisible();

  const me = page.getByRole("listitem", { name: "Moi", exact: true });
  await me.getByLabel("Espèces et épargne").fill("500");
  await page.getByRole("button", { name: "Épouse ou mari", exact: true }).click();
  const wife = page.getByRole("listitem", { name: "Épouse ou mari", exact: true });
  // A French decimal comma: four hundred and a half.
  await wife.getByLabel("Espèces et épargne").fill("400,50");
  await expect(page.getByRole("heading", { name: "Personne dans votre famille ne doit la zakat" })).toBeVisible();
  await expect(page.getByText(/^Additionnés, les biens de votre famille font 900,50\s\$US/)).toContainText(
    "Sous le nisab, chacun pris seul : vous et votre épouse ou votre mari.",
  );

  // 10 g of 22 carat gold is 916 more: now she owes 2.5% of 1 316,50.
  await expect(wife.getByLabel("Carats").locator("option:checked")).toHaveText("22 carats (916)");
  await wife.getByLabel("Or, en grammes").fill("10");
  await expect(wife.getByText("Votre épouse ou votre mari doit cette somme, sur son propre argent.")).toBeVisible();
  await expect(page.getByRole("heading", { name: /^Votre famille donne 32,91\s\$US$/ })).toBeVisible();
  await expect(me.getByText("Rien à payer sur vos seuls biens.")).toBeVisible();
  await expect(page.getByText(/Sous le nisab, chacun pris seul : vous\.$/)).toBeVisible();
  await expectNoHorizontalScroll(page);

  // Kept in this browser, and read back with the comma it was typed with.
  await page.reload();
  await expect(page.getByRole("listitem", { name: "Épouse ou mari", exact: true }).getByLabel("Espèces et épargne")).toHaveValue("400,50");
  await expect(page.getByRole("heading", { name: /^Votre famille donne 32,91\s\$US$/ })).toBeVisible();
});

test("the quiz is in Indonesian: Ya or Tidak, the reason at once, and a missed question asked again", async ({ page }) => {
  await page.goto("/id/quiz");
  await expect(page.getByRole("heading", { level: 1, name: "Zakat dalam sepuluh pertanyaan" })).toBeVisible();
  await untilInteractive(page, 'section[aria-labelledby="quiz-question"] button');
  await expect(page.getByRole("list", { name: "Pertanyaan 1 dari 10" })).toBeVisible();
  await expect(page.getByText("Apakah ini wajib dizakati?", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Rumah yang Anda tinggali" })).toBeVisible();

  // A wrong answer is explained, in Indonesian.
  await page.getByRole("button", { name: "Ya", exact: true }).click();
  await expect(page.getByText("Kurang tepat")).toBeVisible();
  await expect(page.getByText(/^Tidak\. Rumah untuk ditinggali sendiri tidak dihitung/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Berikutnya" })).toBeFocused();
  await page.keyboard.press("Enter");

  // The rest answered right.
  for (const [i, yes] of [true, false, false, true, true, true, false, false, true].entries()) {
    await page.getByRole("button", { name: yes ? "Ya" : "Tidak", exact: true }).click();
    await expect(page.getByText("Benar", { exact: true })).toBeVisible();
    if (i === 4) {
      // A brother or sister: the answer opens with its own "Ya, jika…", so it is not said twice.
      await expect(page.getByText("Bolehkah saya memberi zakat kepada…", { exact: true })).toBeVisible();
      await expect(page.getByText(/^Ya, jika mereka membutuhkan\./)).toBeVisible();
      await expect(page.getByText("Ya, jika membutuhkan", { exact: true })).toHaveCount(0);
    }
    await page.getByRole("button", { name: /^(Berikutnya|Lihat skor saya)$/ }).click();
  }
  await expect(page.getByRole("heading", { name: "9 dari 10" })).toBeVisible();
  await expect(page.getByText("Bagus sekali. Baca satu atau dua yang terlewat, dan Anda sudah menguasainya.")).toBeVisible();
  // The missed question is asked again as a sentence, the name's first letter made small.
  await expect(page.getByText("Apakah rumah yang Anda tinggali wajib dizakati?", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Tidak: baca alasannya" })).toHaveAttribute("href", "/id/what-counts#home");
  await expect(page.getByRole("link", { name: "Hitung zakat saya" })).toHaveAttribute("href", "/id/guide");
  await expectNoHorizontalScroll(page);

  // Where the answers come from: the two pages, by their Indonesian titles.
  await page.getByText("Dari mana jawabannya").click();
  await expect(page.getByRole("link", { name: "Apakah … wajib dizakati?" })).toHaveAttribute("href", "/id/what-counts");
  await expect(page.getByRole("link", { name: "Bolehkah saya memberi zakat kepada…?" })).toHaveAttribute("href", "/id/who-can-receive");

  await page.getByRole("button", { name: "Main lagi" }).click();
  await expect(page.getByRole("heading", { name: "Rumah yang Anda tinggali" })).toBeVisible();
});

test("figures typed in English keep their value when the family page is used in French", async ({ page }) => {
  await page.route("**/api/metals?*", (route) =>
    route.fulfill({ json: { currency: "USD", goldPricePerGram: 100, silverPricePerGram: 1.2, source: "test prices" } }),
  );
  await page.goto("/family");
  await untilInteractive(page, "#me-0-cash");
  await page.locator("#tool-currency").selectOption("USD");
  // In English, "1,500" is fifteen hundred.
  await page.getByRole("listitem", { name: "Me", exact: true }).getByLabel("Cash and savings").fill("1,500");
  await expect(page.getByRole("heading", { name: /^Your family gives US\$37\.50$/ })).toBeVisible();

  // In French, "1,500" would be one and a half; typing there must not turn it into that.
  await page.goto("/fr/family");
  await untilInteractive(page, "#me-0-cash");
  await page.locator("#tool-currency").selectOption("USD");
  await page.getByRole("button", { name: "Épouse ou mari", exact: true }).click();
  await page.getByRole("listitem", { name: "Épouse ou mari", exact: true }).getByLabel("Espèces et épargne").fill("400,50");
  await expect(page.getByRole("heading", { name: /^Votre famille donne 37,50\s\$US$/ })).toBeVisible();
});

test("the farm page is in Bengali: maund and kilograms, each herd's answer, and Bengali counting", async ({ page }) => {
  await page.goto("/bn/farm");
  await untilInteractive(page, "#farm-harvest");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("ফসল ও পশুর যাকাত");

  // 30 maund is 1,200 kg: a tenth by rain, half a tenth by pump.
  await page.locator("#farm-unit").selectOption("maund");
  await page.locator("#farm-harvest").fill("30");
  await expect(page.getByText("3 মণ (120 কেজি) দিন")).toBeVisible();
  await expect(page.getByRole("img", { name: "প্রতি দশ বস্তার এক বস্তা দিতে হয়" })).toBeVisible();
  await page.getByText("পাম্প, কূপ বা কেনা পানি", { exact: true }).click();
  await expect(page.getByText("1.5 মণ (60 কেজি) দিন")).toBeVisible();
  await page.locator("#farm-harvest").fill("10");
  await expect(page.getByText("নিসাবের নিচে", { exact: true })).toBeVisible();

  await page.locator("#farm-sheep").fill("150");
  await page.locator("#farm-cattle").fill("70");
  await page.locator("#farm-camels").fill("4");
  await expect(page.getByText("2টি ছাগল বা ভেড়া দিন")).toBeVisible();
  await expect(page.getByText("1টি মুসিন্নাহ এবং 1টি তাবি দিন")).toBeVisible();
  await expect(page.getByText("এখনো কিছু নয়: যাকাত শুরু হয় 5 থেকে")).toBeVisible();
  await expectNoHorizontalScroll(page);

  // Fed or working animals are not counted; those kept to sell go to the calculator, in Bengali.
  await page.getByText("কেনা বা চাষ করা খাবার খেয়েছে", { exact: true }).click();
  await expect(page.getByText("2টি ছাগল বা ভেড়া দিন")).toHaveCount(0);
  const animals = page.getByRole("region", { name: "আপনার পশু" });
  await expect(animals.getByRole("link", { name: "ক্যালকুলেটরে" })).toHaveAttribute("href", "/bn/calculator");
});

test("the farm page in Arabic names two animals, and a few, as Arabic does", async ({ page }) => {
  await page.goto("/ar/farm");
  await untilInteractive(page, "#farm-sheep");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.locator("#farm-sheep").fill("150");
  await page.locator("#farm-cattle").fill("70");
  await expect(page.getByText("زكاتك: شاتان")).toBeVisible();
  await expect(page.getByText("زكاتك: مسنّة واحدة وتبيع واحد")).toBeVisible();
  await page.locator("#farm-sheep").fill("1000");
  await expect(page.getByText("زكاتك: 10 شياه")).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test("money lent and borrowed is in Arabic: written down, and its note and reminder in Arabic", async ({ page }) => {
  const m = arWords.debtsPage;
  const w = m.helper;
  const who = "العم أحمد";
  await page.clock.setFixedTime(new Date("2026-10-11T10:00:00"));
  await page.goto("/ar/debts");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(m.title);
  await untilInteractive(page, "#debts-add ~ div button");
  await page.getByRole("button", { name: w.owesMe }).click();
  await expect(page.locator("#debt-amount")).toBeFocused();
  await page.fill("#debt-amount", "5000");
  await page.fill("#debt-who", who);
  await page.getByText(w.addDate).click();
  await page.fill("#debt-due", "2026-12-01");
  await page.getByRole("button", { name: w.add }).click();
  await expect(page.getByText(w.saved, { exact: true })).toBeVisible();
  const ahmed = page.getByRole("listitem").filter({ hasText: fmt(w.owesYou.named, { who }) });
  await expect(ahmed).toBeVisible();
  expect(await page.locator("main").innerText()).not.toMatch(/Someone owes|Written down|Owed to you|Not paid back/);
  await expectNoHorizontalScroll(page);
  // The reminder on the pay-back day is in Arabic too, and opens the Arabic page.
  const download = page.waitForEvent("download");
  await ahmed.getByRole("button", { name: new RegExp(fmt(w.remindOn, { date: ".+" })) }).click();
  const file = await download;
  const ics = Buffer.concat(await (await file.createReadStream()).toArray()).toString("utf8");
  expect(ics).toContain(`SUMMARY:${fmt(w.reminder.theyPay.named, { who })}`);
  expect(ics).toContain("/ar/debts");
  expect(ics).toContain("DTSTART;VALUE=DATE:20261201");
  await expect(page.getByRole("link", { name: m.next.guide })).toHaveAttribute("href", "/ar/guide");
});

test("money lent and borrowed is in French: what you owe, in French figures, used in your zakat", async ({ page }) => {
  const w = frWords.debtsPage.helper;
  await page.goto("/fr/debts");
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(frWords.debtsPage.title);
  await untilInteractive(page, "#debts-add ~ div button");
  await page.getByRole("button", { name: w.iOwe }).click();
  await page.fill("#debt-amount", "1300");
  await page.getByRole("button", { name: w.add }).click();
  await expect(page.locator("p", { hasText: w.youOwe.replace("{amount}", "").trim() })).toContainText(/1\s300/);
  await expect(page.getByRole("listitem").filter({ hasText: w.youOweThem.nobody })).toBeVisible();
  await page.getByRole("button", { name: w.zakat.use }).click();
  await expect(page.getByText(w.zakat.added)).toBeVisible();
  await expect(page.getByRole("link", { name: w.zakat.see })).toHaveAttribute("href", "/fr/guide");
  const draft = await page.evaluate(() => JSON.parse(localStorage.getItem("mizan-calculator-v1") ?? "{}"));
  expect(draft.debts).toBe("1300");
  await expectNoHorizontalScroll(page);
});

test("the calculator's lines for registered accounts are in Arabic, each account keeping its own name", async ({ page }) => {
  const m = arWords.calc;
  const w = m.accounts;
  await page.route("**/api/metals?*", (route) => route.fulfill({ json: { ...PRICES, currency: "CAD" } }));
  await page.goto("/ar/calculator");
  await calcCurrency(page, "CAD");
  await page.getByText(m.moreKinds).click();
  await expect(page.locator("#calc-account-rrsp-label")).toHaveText(w.kinds.rrsp.label);
  await expect(page.getByText(w.kinds.tfsa.hint)).toBeVisible();
  await page.fill("#calc-account-rrsp", "10000");
  await expect(page.locator('label[for="calc-account-rrsp-method"]')).toHaveText(w.countAs);
  await expect(page.locator("#calc-account-rrsp-method option:checked")).toHaveText(w.methods.accessible);
  await expect(page.locator('label[for="calc-account-rrsp-cost"]')).toHaveText(w.lost);
  // The answer names the line as the calculator does.
  await expect(page.locator("#result dt", { hasText: w.kinds.rrsp.label })).toBeVisible();
  await page.getByText(w.differ).click();
  await expect(page.getByText(w.views.CAD[1])).toBeVisible();
  await expect(page.getByText(w.unreviewed)).toBeVisible();
  expect(await page.locator("main").innerText()).not.toMatch(
    /Count it as|Where scholars differ|What you could take out|Retirement savings|No scholar has reviewed/,
  );
  await expectNoHorizontalScroll(page);
});

test("the page for gifts reads in Arabic and independence in French, neither marked as English", async ({ page }) => {
  const gifts = arWords.donatePage;
  await page.goto("/ar/donate");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(gifts.title);
  const main = page.locator("main");
  await expect(main.getByRole("link", { name: gifts.give })).toHaveAttribute("href", DONATE_URL);
  await expect(main.getByRole("link", { name: arWords.who.title })).toHaveAttribute("href", "/ar/who-can-receive");
  await expect(main.getByRole("link", { name: gifts.why })).toHaveAttribute("href", "/ar/independence");
  // Nothing on it says "in English", and the footer leads to it without saying so.
  await expect(main).not.toContainText(arWords.common.inEnglish.trim());
  const footer = page.getByRole("contentinfo");
  for (const [name, href] of [
    [arWords.common.footer.donate, "/ar/donate"],
    [arWords.common.footer.independence, "/ar/independence"],
  ]) {
    await expect(footer.getByRole("link", { name, exact: true })).toHaveAttribute("href", href);
  }
  await expectNoHorizontalScroll(page);

  const fr = frWords.independencePage;
  await page.goto("/fr/independence");
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(fr.title);
  await expect(page.getByText(fr.ads.text)).toBeVisible();
  await expect(
    page.getByRole("contentinfo").getByRole("link", { name: frWords.common.footer.independence, exact: true }),
  ).toHaveAttribute("href", "/fr/independence");
  // Only the privacy policy and the method are in English, and their links say so.
  await expect(main.getByRole("link", { name: fr.privacy + frWords.common.inEnglish })).toHaveAttribute("href", "/privacy");
  await expect(main.getByRole("link", { name: frWords.donatePage.title })).toHaveAttribute("href", "/fr/donate");
  await expectNoHorizontalScroll(page);
});
