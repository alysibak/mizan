import { describe, expect, it } from "vitest";
import { STALE_AFTER_DAYS, agoWords, allUpdatedToday, daysSince, daysSinceAnyUpdate, staleDays } from "./updated";

describe("daysSince", () => {
  const now = new Date("2026-12-22T15:00:00Z");

  it("counts calendar days in the person's own time zone", () => {
    // 11 pm in Toronto on the 20th is already the 21st in UTC.
    expect(daysSince("2026-12-21T04:00:00.000Z", "America/Toronto", now)).toBe(2);
    expect(daysSince("2026-12-21T04:00:00.000Z", "UTC", now)).toBe(1);
    expect(daysSince("2026-12-22T01:00:00.000Z", "Asia/Kuala_Lumpur", now)).toBe(0);
  });

  it("reads SQLite's own timestamps as UTC", () => {
    expect(daysSince("2026-12-19 10:00:00", null, now)).toBe(3);
  });

  it("knows nothing about a figure never recorded, or a stamp it cannot read", () => {
    expect(daysSince(null, "UTC", now)).toBeNull();
    expect(daysSince("", "UTC", now)).toBeNull();
    expect(daysSince("not a date", "UTC", now)).toBeNull();
  });

  it("never counts a stamp from a clock ahead as the future", () => {
    expect(daysSince("2026-12-23T10:00:00.000Z", "UTC", now)).toBe(0);
  });
});

describe("agoWords", () => {
  it("says days, then weeks, months and years", () => {
    expect(agoWords(0, "en-CA")).toBe("today");
    expect(agoWords(1, "en-CA")).toBe("yesterday");
    expect(agoWords(3, "en-CA")).toBe("3 days ago");
    expect(agoWords(7, "en-CA")).toBe("last week");
    expect(agoWords(20, "en-CA")).toBe("2 weeks ago");
    expect(agoWords(35, "en-CA")).toBe("last month");
    expect(agoWords(160, "en-CA")).toBe("5 months ago");
    expect(agoWords(400, "en-CA")).toBe("last year");
    expect(agoWords(800, "en-CA")).toBe("2 years ago");
  });

  it("speaks the account's language, with its own digits setting", () => {
    expect(agoWords(3, "fr-FR")).toBe("il y a 3 jours");
    expect(agoWords(3, "ar-u-nu-latn")).toContain("3");
    expect(agoWords(0, "tr-TR")).toBe("bugün");
  });
});

describe("daysSinceAnyUpdate", () => {
  const now = new Date("2026-12-22T15:00:00Z");

  it("goes by the freshest figure: touching one means the person has been looking", () => {
    expect(daysSinceAnyUpdate(["2026-06-01T10:00:00.000Z", "2026-12-12T10:00:00.000Z", "2026-09-30 08:00:00"], "UTC", now)).toBe(10);
  });

  it("leaves out figures from before dates were kept, and knows nothing when none has one", () => {
    expect(daysSinceAnyUpdate([null, "2026-08-01T10:00:00.000Z", undefined], "UTC", now)).toBe(143);
    expect(daysSinceAnyUpdate([null, undefined], "UTC", now)).toBeNull();
    expect(daysSinceAnyUpdate([], "UTC", now)).toBeNull();
  });

  it("calls figures old after about three months", () => {
    expect(STALE_AFTER_DAYS).toBe(90);
  });
});

describe("staleDays", () => {
  const now = new Date("2026-12-22T15:00:00Z");

  it("says how old the figures are from three months on, and nothing before", () => {
    expect(staleDays(["2026-09-23T10:00:00.000Z"], "UTC", now)).toBe(90);
    expect(staleDays(["2026-09-24T10:00:00.000Z"], "UTC", now)).toBeNull();
    expect(staleDays(["2026-09-23T10:00:00.000Z", "2026-12-01T10:00:00.000Z"], "UTC", now)).toBeNull();
    expect(staleDays([null], "UTC", now)).toBeNull();
  });
});

describe("allUpdatedToday", () => {
  const now = new Date("2026-12-22T15:00:00Z");

  it("is true only when every figure was entered or confirmed today, in the person's own time zone", () => {
    expect(allUpdatedToday(["2026-12-22T08:00:00.000Z", "2026-12-22 14:00:00"], "UTC", now)).toBe(true);
    expect(allUpdatedToday(["2026-12-22T08:00:00.000Z", "2026-12-21T23:00:00.000Z"], "UTC", now)).toBe(false);
    // 11 pm on the 21st in Toronto is already the 22nd in UTC, and still yesterday there.
    expect(allUpdatedToday(["2026-12-22T04:00:00.000Z"], "America/Toronto", now)).toBe(false);
  });

  it("is false for a figure from before dates were kept, and when there are no figures", () => {
    expect(allUpdatedToday(["2026-12-22T08:00:00.000Z", null], "UTC", now)).toBe(false);
    expect(allUpdatedToday([], "UTC", now)).toBe(false);
  });
});
