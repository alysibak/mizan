import { describe, it, expect } from "vitest";
import { gregorianToHijri, hawlDueDate, hijriToGregorian, formatHijri, ramadanStatus, zakatDayFrom } from "./hijri";

describe("Umm al-Qura", () => {
  it("matches the published 1 Muharram 1446 (7 July 2024)", () => {
    expect(gregorianToHijri("2024-07-07", "umalqura")).toEqual({ year: 1446, month: 1, day: 1 });
    // The tabular calendar puts it a day later.
    expect(gregorianToHijri("2024-07-07", "tabular").day).toBe(30);
  });

  it("round-trips every day across five years", () => {
    for (let t = Date.UTC(2023, 0, 1); t < Date.UTC(2028, 0, 1); t += 86_400_000) {
      const h = gregorianToHijri(new Date(t), "umalqura");
      if (hijriToGregorian(h, "umalqura").getTime() !== t) {
        throw new Error(`round trip failed for ${new Date(t).toISOString()}`);
      }
    }
  });

  it("falls due one Umm al-Qura year later", () => {
    const due = hawlDueDate("2024-07-07", "umalqura");
    expect(gregorianToHijri(due, "umalqura")).toEqual({ year: 1447, month: 1, day: 1 });
    expect(formatHijri(due, "umalqura")).toBe("1 Muharram 1447 AH");
  });

  it("lands on the next day when the anniversary month is short", () => {
    // Find a day 30 whose month a year later has 29 days.
    for (let t = Date.UTC(2024, 0, 1); t < Date.UTC(2026, 0, 1); t += 86_400_000) {
      const h = gregorianToHijri(new Date(t), "umalqura");
      if (h.day !== 30) continue;
      const due = hawlDueDate(new Date(t), "umalqura");
      const dh = gregorianToHijri(due, "umalqura");
      const sameDay = dh.year === h.year + 1 && dh.month === h.month && dh.day === 30;
      const rolledOver =
        dh.day === 1 &&
        dh.month === (h.month % 12) + 1 &&
        dh.year === h.year + 1 + (h.month === 12 ? 1 : 0);
      expect(sameDay || rolledOver).toBe(true);
    }
  });
});

describe("zakatDayFrom", () => {
  const day = (iso: string) => new Date(`${iso}T00:00:00Z`);
  const from = (start: string, on: string, calendar: "umalqura" | "tabular" = "umalqura") =>
    zakatDayFrom(start, day(on), calendar).toISOString().slice(0, 10);

  // 1 Ramadan: 18 February 2026, then 8 February 2027 and 28 January 2028.
  it("is the end of the first year until that has passed, never the start itself", () => {
    expect(from("2026-02-18", "2026-02-18")).toBe("2027-02-08");
    expect(from("2026-02-18", "2027-01-01")).toBe("2027-02-08");
    expect(from("2026-02-18", "2027-02-08")).toBe("2027-02-08");
    // A start still to come has its first zakat day a year after it.
    expect(from("2026-02-18", "2025-06-01")).toBe("2027-02-08");
  });

  it("goes on to the next year's when the last one was never closed", () => {
    expect(from("2026-02-18", "2027-02-09")).toBe("2028-01-28");
    expect(from("2024-03-11", "2027-02-01")).toBe("2027-02-08");
  });

  it("is one of the days the years are closed on, whichever day it is asked for", () => {
    for (const calendar of ["umalqura", "tabular"] as const) {
      // The last day of a long month, whose anniversary can fall a day on.
      for (const start of ["2024-07-06", "2025-06-25", "2026-02-18", "2023-05-20"]) {
        const h = gregorianToHijri(start, calendar);
        const days = [1, 2, 3, 4, 5].map((n) =>
          hijriToGregorian({ year: h.year + n, month: h.month, day: h.day }, calendar).getTime(),
        );
        for (let t = Date.parse(start); t <= days[3]; t += 86_400_000) {
          expect(zakatDayFrom(start, new Date(t), calendar).getTime()).toBe(days.find((d) => d >= t));
        }
      }
    }
  });
});

describe("ramadanStatus", () => {
  const near = (a: Date, iso: string, days = 2) =>
    Math.abs(a.getTime() - new Date(`${iso}T00:00:00Z`).getTime()) <= days * 86_400_000;

  it("counts down to the next Ramadan", () => {
    const s = ramadanStatus(new Date("2026-10-11T00:00:00Z"));
    expect(s.inRamadan).toBe(false);
    expect(s.hijriYear).toBe(1448);
    expect(near(s.start, "2027-02-08")).toBe(true);
    expect(s.daysUntil).toBeGreaterThan(115);
    expect(s.daysUntil).toBeLessThan(125);
    expect(s.day).toBeNull();
  });

  it("knows when it is Ramadan, and when Eid falls", () => {
    const s = ramadanStatus(new Date("2026-03-01T00:00:00Z"));
    expect(s.inRamadan).toBe(true);
    expect(s.hijriYear).toBe(1447);
    expect(s.day).toBeGreaterThanOrEqual(10);
    expect(s.day).toBeLessThanOrEqual(13);
    expect(s.daysUntil).toBe(0);
    expect(near(s.eid, "2026-03-20")).toBe(true);
  });

  it("looks to next year once Ramadan has passed", () => {
    const s = ramadanStatus(new Date("2026-04-15T00:00:00Z"), "tabular");
    expect(s.hijriYear).toBe(1448);
    expect(s.inRamadan).toBe(false);
  });
});

describe("Eid keeps Zakat al-Fitr in view", () => {
  // Umm al-Qura: 1 Shawwal 1448 is 9 March 2027.
  it("on the first two days of Shawwal, and not after", () => {
    expect(ramadanStatus(new Date("2027-03-08T00:00:00Z")).eidDay).toBeNull();
    expect(ramadanStatus(new Date("2027-03-09T00:00:00Z")).eidDay).toBe(1);
    expect(ramadanStatus(new Date("2027-03-10T00:00:00Z")).eidDay).toBe(2);
    expect(ramadanStatus(new Date("2027-03-11T00:00:00Z")).eidDay).toBeNull();
  });
});
