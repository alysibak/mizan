import { describe, it, expect } from "vitest";
import { eveningsCalendar, hawlCalendar, HAWL_WORDS_EN } from "./ics";
import { appMessagesFor } from "@/i18n/app";

describe("hawlCalendar", () => {
  const now = new Date("2026-10-02T12:00:00Z");

  it("makes an all-day event with an optional reminder", () => {
    const ics = hawlCalendar({ dueDay: "2027-08-07", calendarLabel: "tabular", now, alarm: true });
    expect(ics).toContain("DTSTART;VALUE=DATE:20270807");
    expect(ics).toContain("DTEND;VALUE=DATE:20270808");
    expect(ics).toContain("TRIGGER:-P1D");
    expect(ics.split("\r\n").filter((l) => l === "BEGIN:VEVENT")).toHaveLength(1);
  });

  it("adds the next zakat day once the first has passed, each with its own reminder", () => {
    const ics = hawlCalendar({ dueDay: "2027-02-08", later: ["2028-01-28"], calendarLabel: "Umm al-Qura", now, alarm: true });
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(ics.match(/TRIGGER:-P1D/g)).toHaveLength(2);
    expect(ics).toContain("UID:hawl-20270208@mizan.app");
    expect(ics).toContain("UID:hawl-20280128@mizan.app");
    expect(ics).toContain("DTSTART;VALUE=DATE:20280128");
  });

  it("is an empty calendar without a hawl", () => {
    expect(hawlCalendar({ dueDay: null, calendarLabel: "tabular", now })).not.toContain("VEVENT");
  });

  it("carries a title and note in the visitor's language, escaped", () => {
    const ics = hawlCalendar({
      dueDay: "2027-09-30",
      calendarLabel: "lunar",
      now,
      summary: "زکوٰۃ: دوبارہ حساب کا وقت",
      description: "One year, check the moon; then work it out again\\",
    });
    expect(ics).toContain("SUMMARY:زکوٰۃ: دوبارہ حساب کا وقت");
    expect(ics).toContain("DESCRIPTION:One year\\, check the moon\\; then work it out again\\\\");
  });

  it("never mentions money", () => {
    expect(hawlCalendar({ dueDay: "2027-08-07", calendarLabel: "tabular", now })).not.toMatch(/\$|zakat due|\d+\.\d\d/i);
  });

  it("keeps its English words with the account's English words", () => {
    expect(appMessagesFor("en").calendarFile).toEqual(HAWL_WORDS_EN);
  });

  it("writes the zakat day in the account's language, escaped", () => {
    const words = { ...appMessagesFor("fr").calendarFile, tomorrow: "Demain, inshaAllah; prêt ?" };
    const ics = hawlCalendar({ dueDay: "2027-08-07", calendarLabel: "Umm al-Qura", now, alarm: true, name: "Mizan, jour", words });
    expect(ics).toContain("SUMMARY:Mizan — votre jour de zakat");
    expect(ics).toContain(`DESCRIPTION:${words.description.ummAlQura}`);
    expect(ics).toContain("DESCRIPTION:Demain\\, inshaAllah\\; prêt ?");
    expect(ics).toContain("X-WR-CALNAME:Mizan\\, jour");
    const ar = hawlCalendar({ dueDay: "2027-08-07", calendarLabel: "lunar", now, words: appMessagesFor("ar").calendarFile });
    expect(ar).toContain(`SUMMARY:${appMessagesFor("ar").calendarFile.summary}`);
    expect(ar).toContain(`DESCRIPTION:${appMessagesFor("ar").calendarFile.description.lunar.replace(/,/g, "\\,").replace(/;/g, "\\;")}`);
  });
});

describe("eveningsCalendar", () => {
  it("has one evening event per night, with an alert, at local time", () => {
    const ics = eveningsCalendar({
      uid: "nights",
      time: "19:30",
      now: new Date("2026-10-14T00:00:00Z"),
      events: [
        { day: "2027-02-27", summary: "Night 21: give $10", description: "Last ten nights, plan" },
        { day: "2027-02-28", summary: "Night 22: give $10", description: "Last ten nights" },
      ],
    });
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(ics).toContain("DTSTART:20270227T193000");
    expect(ics).toContain("DTEND:20270227T194500");
    expect(ics).toContain("DESCRIPTION:Last ten nights\\, plan");
    expect(ics.match(/BEGIN:VALARM/g)).toHaveLength(2);
  });
});


describe("daysCalendar", () => {
  it("makes one whole-day event per date, each reminded a week before and on the morning", async () => {
    const { daysCalendar } = await import("./ics");
    const ics = daysCalendar({
      uid: "zakat-day",
      now: new Date("2026-10-20T12:00:00Z"),
      events: [
        { day: "2027-02-08", summary: "Zakat day", description: "Work out and give your zakat." },
        { day: "2028-01-28", summary: "Zakat day", description: "Work out and give your zakat." },
      ],
    });
    expect(ics.split("\r\n").filter((l) => l === "BEGIN:VEVENT")).toHaveLength(2);
    expect(ics).toContain("DTSTART;VALUE=DATE:20270208");
    expect(ics).toContain("DTEND;VALUE=DATE:20270209");
    expect(ics).toContain("TRIGGER:-P7D");
    expect(ics).toContain("TRIGGER:PT9H");
    expect(ics).toContain("UID:zakat-day-20280128@mizan.app");
  });

  it("can leave out the week-before reminder, for something every month", async () => {
    const { daysCalendar } = await import("./ics");
    const ics = daysCalendar({
      uid: "zakat-month",
      weekBefore: false,
      events: [{ day: "2026-11-20", summary: "Zakat: US$125.00", description: "From your monthly plan." }],
    });
    expect(ics).not.toContain("TRIGGER:-P7D");
    expect(ics).toContain("TRIGGER:PT9H");
  });
});

describe("weeklyCalendar", () => {
  it("repeats on the chosen weekdays until the day given, reminding the evening before", async () => {
    const { weeklyCalendar } = await import("./ics");
    const ics = weeklyCalendar({
      start: "2026-10-22",
      until: "2027-02-07",
      days: ["MO", "TH"],
      summary: "Make up a fast",
      description: "From Mizan.",
      uid: "fasts",
    });
    expect(ics).toContain("RRULE:FREQ=WEEKLY;BYDAY=MO,TH;UNTIL=20270207");
    expect(ics).toContain("DTSTART;VALUE=DATE:20261022");
    expect(ics).toContain("TRIGGER:-PT4H");
    expect(ics).toContain("DESCRIPTION:Tomorrow: Make up a fast");
    expect(ics.split("\r\n").filter((l) => l === "BEGIN:VEVENT")).toHaveLength(1);
  });

  it("says the alarm in the page's language when given it", async () => {
    const { weeklyCalendar } = await import("./ics");
    const ics = weeklyCalendar({
      start: "2026-10-22",
      until: "2027-02-07",
      days: ["MO", "TH"],
      summary: "Bir oruç kaza edin",
      description: "Mizan'dan.",
      alarm: "Yarın: Bir oruç kaza edin",
      uid: "fasts",
    });
    expect(ics).toContain("DESCRIPTION:Yarın: Bir oruç kaza edin");
    expect(ics).not.toContain("Tomorrow");
  });
});
