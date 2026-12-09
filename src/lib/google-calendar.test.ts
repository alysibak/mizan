import { describe, expect, it } from "vitest";
import { addDays, googleCalendarUrl, googleSubscribeUrl, isAndroid } from "./google-calendar";

const params = (url: string) => new URL(url).searchParams;

describe("googleCalendarUrl", () => {
  it("opens a new event in Google Calendar, filled in", () => {
    const url = googleCalendarUrl({ title: "Zakat day", day: "2027-02-08", details: "Work it out again." });
    expect(url.startsWith("https://calendar.google.com/calendar/render?action=TEMPLATE&")).toBe(true);
    expect(params(url).get("text")).toBe("Zakat day");
    expect(params(url).get("details")).toBe("Work it out again.");
    expect(params(url).has("recur")).toBe(false);
  });

  it("gives a whole day as that day to the start of the next", () => {
    expect(params(googleCalendarUrl({ title: "x", day: "2027-02-08" })).get("dates")).toBe("20270208/20270209");
  });

  it("carries a whole day over the end of a month, a leap February and a year", () => {
    const dates = (day: string) => params(googleCalendarUrl({ title: "x", day })).get("dates");
    expect(dates("2027-01-31")).toBe("20270131/20270201");
    expect(dates("2027-02-28")).toBe("20270228/20270301");
    expect(dates("2028-02-28")).toBe("20280228/20280229");
    expect(dates("2028-02-29")).toBe("20280229/20280301");
    expect(dates("2026-04-30")).toBe("20260430/20260501");
    expect(dates("2026-12-31")).toBe("20261231/20270101");
  });

  it("gives a time of day without a time zone, so it stays the phone's own", () => {
    const evening = params(googleCalendarUrl({ title: "x", day: "2027-02-27", time: "19:30", minutes: 15 }));
    expect(evening.get("dates")).toBe("20270227T193000/20270227T194500");
    // Fifteen minutes unless said, and past midnight into the next day, month and year.
    expect(params(googleCalendarUrl({ title: "x", day: "2026-12-31", time: "23:50" })).get("dates")).toBe(
      "20261231T235000/20270101T000500",
    );
  });

  it("encodes every value, a space as %20 and never +", () => {
    const title = "Zakat: give or put aside US$125 a month";
    const details = "50% & more? a+b=c #1 / 2\nNext line: https://mizan.app/my#given";
    const url = googleCalendarUrl({ title, day: "2026-11-20", details });
    expect(url).not.toContain("+");
    expect(url).not.toContain(" ");
    expect(url).toContain("text=Zakat%3A%20give%20or%20put%20aside%20US%24125%20a%20month");
    expect(url).toContain("%0ANext%20line");
    // Nothing in the words can start another parameter or a fragment.
    expect(url.split("&")).toHaveLength(4);
    expect(new URL(url).hash).toBe("");
    expect(params(url).get("text")).toBe(title);
    expect(params(url).get("details")).toBe(details);
    expect(params(url).get("dates")).toBe("20261120/20261121");
  });

  it("keeps right-to-left words whole: Arabic, Urdu, and the marks between them", () => {
    const arabic = "الزكاة: حان وقت حسابها من جديد";
    const urdu = "زکوٰۃ: دوبارہ حساب کا وقت";
    const details = `مرّت سنة هجرية منذ آخر مرة حسبت فيها زكاتك، تحقّق من التاريخ.\n${urdu}۔ https://mizan.app/ur/guide`;
    const url = googleCalendarUrl({ title: arabic, day: "2027-12-09", details });
    // Sent as UTF-8, percent-encoded: ا is D8 A7.
    expect(url).toContain("text=%D8%A7%D9%84%D8%B2%D9%83%D8%A7%D8%A9");
    expect(url).not.toMatch(/[؀-ۿ]/);
    expect(params(url).get("text")).toBe(arabic);
    expect(params(url).get("details")).toBe(details);
    expect(params(googleCalendarUrl({ title: urdu, day: "2027-12-09" })).get("text")).toBe(urdu);
  });

  it("adds a repeat as an iCalendar rule", () => {
    const monthly = googleCalendarUrl({ title: "x", day: "2026-11-20", repeat: "FREQ=MONTHLY;COUNT=3" });
    expect(params(monthly).get("recur")).toBe("RRULE:FREQ=MONTHLY;COUNT=3");
    expect(monthly).toContain("recur=RRULE%3AFREQ%3DMONTHLY%3BCOUNT%3D3");
    const weekly = googleCalendarUrl({ title: "x", day: "2026-12-10", repeat: "FREQ=WEEKLY;BYDAY=MO,TH;UNTIL=20270208" });
    expect(params(weekly).get("recur")).toBe("RRULE:FREQ=WEEKLY;BYDAY=MO,TH;UNTIL=20270208");
  });
});

describe("googleSubscribeUrl", () => {
  it("asks Google Calendar to add a feed by its link, as webcal", () => {
    const url = googleSubscribeUrl("https://mizan.app/api/calendar/abc_DEF-123.ics");
    expect(url).toBe("https://calendar.google.com/calendar/render?cid=webcal%3A%2F%2Fmizan.app%2Fapi%2Fcalendar%2Fabc_DEF-123.ics");
    expect(params(url).get("cid")).toBe("webcal://mizan.app/api/calendar/abc_DEF-123.ics");
  });
});

describe("addDays", () => {
  it("counts over months and years", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-03-01", -1)).toBe("2027-02-28");
    expect(addDays("2026-12-09", 0)).toBe("2026-12-09");
  });
});

describe("isAndroid", () => {
  const PIXEL = "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Mobile Safari/537.36";
  const SAMSUNG = "Mozilla/5.0 (Linux; Android 13; SAMSUNG SM-A145F) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0.0.0 Mobile Safari/537.36";
  const FIREFOX = "Mozilla/5.0 (Android 14; Mobile; rv:128.0) Gecko/128.0 Firefox/128.0";
  const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1";
  const WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Safari/537.36";
  const LINUX_DESKTOP = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Safari/537.36";

  it("knows Android phones by what the browser says", () => {
    expect(isAndroid({ userAgent: PIXEL })).toBe(true);
    expect(isAndroid({ userAgent: SAMSUNG })).toBe(true);
    expect(isAndroid({ userAgent: FIREFOX })).toBe(true);
    expect(isAndroid({ userAgent: PIXEL, userAgentData: { platform: "Android" } })).toBe(true);
  });

  it("knows Chrome on Android showing the desktop site, by its platform", () => {
    expect(isAndroid({ userAgent: LINUX_DESKTOP, userAgentData: { platform: "Android" } })).toBe(true);
  });

  it("leaves iPhones and computers alone", () => {
    expect(isAndroid({ userAgent: IPHONE })).toBe(false);
    expect(isAndroid({ userAgent: WINDOWS, userAgentData: { platform: "Windows" } })).toBe(false);
    expect(isAndroid({ userAgent: LINUX_DESKTOP, userAgentData: { platform: "Linux" } })).toBe(false);
    expect(isAndroid({})).toBe(false);
  });
});
