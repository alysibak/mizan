import { test, expect } from "@playwright/test";

// A walk through Ramadan 1448 by the Umm al-Qura calendar (1 Ramadan is
// 8 February 2027, Eid al-Fitr 9 March), so a date bug in the countdown, the
// day of Ramadan or the Zakat al-Fitr prompt shows up before Ramadan does.
const SEASON: { day: string; en: RegExp; ur: RegExp; fitr: boolean }[] = [
  { day: "2027-01-25", en: /Ramadan 1448 begins around .*, in 14 days/, ur: /رمضان 1448/, fitr: false },
  { day: "2027-02-08", en: /It is Ramadan, day 1\./, ur: /رمضان کا 1واں دن/, fitr: true },
  { day: "2027-02-28", en: /It is Ramadan, day 21\./, ur: /رمضان کا 21واں دن/, fitr: true },
  { day: "2027-03-08", en: /It is Ramadan, day 29\./, ur: /رمضان کا 29واں دن/, fitr: true },
  // Eid, and the day after (where the moon was seen a day later): Zakat
  // al-Fitr is still asked for, before the countdown to next Ramadan.
  { day: "2027-03-09", en: /Eid Mubarak\. Zakat al-Fitr is given before the Eid prayer/, ur: /عید مبارک/, fitr: true },
  { day: "2027-03-10", en: /Eid Mubarak\./, ur: /عید مبارک/, fitr: true },
  { day: "2027-03-11", en: /Ramadan 1449 begins around .*2028/, ur: /رمضان 1449/, fitr: false },
];

for (const { day, en, ur, fitr: asksFitr } of SEASON) {
  test(`the countdown on ${day}`, async ({ page }) => {
    await page.clock.setFixedTime(new Date(`${day}T10:00:00`));
    await page.goto("/");
    await expect(page.getByText(en)).toBeVisible();
    const fitr = page.getByRole("link", { name: "Work out Zakat al-Fitr" });
    if (asksFitr) await expect(fitr).toBeVisible();
    else await expect(fitr).toHaveCount(0);
    await page.goto("/ur");
    await expect(page.getByText(ur).first()).toBeVisible();
  });
}
