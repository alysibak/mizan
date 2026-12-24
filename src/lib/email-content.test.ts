import { describe, expect, it } from "vitest";
import { LOCALES, type Locale } from "@/i18n/config";
import { EMAILS } from "@/i18n/emails";
import {
  REMINDER_LEAD_DAYS,
  reminderDue,
  reminderEmailMessage,
  reminderKey,
  resetEmailMessage,
  verifyEmailMessage,
} from "./email-content";

const day = (iso: string) => new Date(`${iso}T00:00:00Z`);

describe("reminderDue", () => {
  it("is quiet until a week before the hawl day", () => {
    expect(reminderDue("2026-11-20", day("2026-11-01"))).toBeNull();
    expect(reminderDue("2026-11-20", day("2026-11-12"))).toBeNull();
  });

  it("sends the lead reminder in the last seven days, with the days left", () => {
    expect(REMINDER_LEAD_DAYS).toBe(7);
    expect(reminderDue("2026-11-20", day("2026-11-13"))).toEqual({ kind: "week", daysLeft: 7 });
    expect(reminderDue("2026-11-20", day("2026-11-19"))).toEqual({ kind: "week", daysLeft: 1 });
  });

  it("sends the day-of reminder on the day, or a little late if a run was missed", () => {
    expect(reminderDue("2026-11-20", day("2026-11-20"))).toEqual({ kind: "day", daysLeft: 0 });
    expect(reminderDue("2026-11-20", day("2026-11-22"))).toEqual({ kind: "day", daysLeft: -2 });
  });

  it("says nothing about a hawl day long past", () => {
    expect(reminderDue("2026-11-20", day("2026-11-23"))).toBeNull();
    expect(reminderDue("2025-08-01", day("2026-11-20"))).toBeNull();
  });

  it("keys each reminder by its hawl day, so the next year starts fresh", () => {
    expect(reminderKey("2026-11-20", "week")).toBe("2026-11-20:week");
    expect(reminderKey("2027-11-09", "week")).not.toBe(reminderKey("2026-11-20", "week"));
  });
});

/** Every email there is, in one language. */
const everyEmail = (locale: Locale) => [
  verifyEmailMessage({ to: "a@b.c", name: "Aisha Khan", link: "https://m.app/x", locale }),
  resetEmailMessage({ to: "a@b.c", link: "https://m.app/y", locale }),
  ...[
    { kind: "week" as const, daysLeft: 3 },
    { kind: "week" as const, daysLeft: 1 },
    { kind: "day" as const, daysLeft: 0 },
    { kind: "day" as const, daysLeft: -1 },
  ].map((due) =>
    reminderEmailMessage({
      to: "a@b.c",
      name: "Aisha Khan",
      dueDay: "2026-11-20",
      due,
      calendar: "tabular",
      link: "https://m.app/year",
      locale,
    }),
  ),
];

describe("email messages", () => {
  it.each(LOCALES)("never carry amounts, and are filled in: %s", (locale) => {
    for (const m of everyEmail(locale)) {
      expect(m.text).not.toMatch(/[$£€]\s?\d|\d+\.\d{2}\b/);
      expect(m.to).toBe("a@b.c");
      expect(`${m.subject}\n${m.text}`).not.toMatch(/[{}]|undefined|null/);
      // A link on a line of its own: no full stop runs into it, and none of a right-to-left line.
      expect(m.text.split("\n").filter((line) => line.includes("https://"))).toEqual([
        expect.stringMatching(/^https:\/\/m\.app\/\w+$/),
      ]);
    }
  });

  it("say how long a link works in every language, and what turning reminders off is called", () => {
    for (const locale of LOCALES) {
      const [verify, reset, reminder] = everyEmail(locale);
      expect(verify.text, locale).toContain("24");
      expect(reset.text, locale).toContain("30");
      expect(reminder.text, locale).toContain("20");
      expect(reminder.text, locale).toContain(EMAILS[locale].reminder.stop);
    }
  });

  it("are in the account's language, dates and months too", () => {
    const [verify, reset, soon, tomorrow, today, past] = everyEmail("fr");
    expect(verify.subject).toBe("Confirmez votre e-mail pour Mizan");
    expect(verify.text).toMatch(/^Assalamu alaykoum Aisha,\n\n/);
    expect(reset.subject).toBe("Réinitialisez votre mot de passe Mizan");
    expect(soon.subject).toBe("Votre année de zakat se termine dans 3\u00a0jours");
    expect(tomorrow.subject).toBe("Votre année de zakat se termine demain");
    expect(today.subject).toBe("Votre année de zakat est terminée");
    expect(soon.text).toContain("Votre jour de zakat est le vendredi 20 novembre 2026 (9 Joumada ath-thania 1448 H)");
    expect(past.text).toContain("Votre jour de zakat était le vendredi 20 novembre 2026");

    expect(everyEmail("ar")[2].subject).toBe("يكتمل عام زكاتك بعد 3 أيام");
    expect(everyEmail("tr")[2].text).toContain("20 Kasım 2026 Cuma, 9 Cemaziyelahir 1448 (Hicri): ");
  });

  it("greet by first name and include the link", () => {
    const greeted = (name: string) =>
      verifyEmailMessage({ to: "a@b.c", name, link: "https://m.app/v?t=1", locale: "en" }).text;
    expect(greeted("  Aisha  Khan ")).toMatch(/^Assalamu alaikum Aisha,\n\n/);
    expect(greeted("  Aisha  Khan ")).toContain("https://m.app/v?t=1");
    expect(greeted(" ")).toMatch(/^Assalamu alaikum,\n\n/);
  });

  it("date the reminder in both calendars", () => {
    const m = reminderEmailMessage({
      to: "a@b.c",
      name: "Yusuf",
      dueDay: "2026-11-20",
      due: { kind: "day", daysLeft: 0 },
      calendar: "tabular",
      link: "https://m.app/year",
      locale: "en",
    });
    expect(m.subject).toBe("Your zakat year is complete");
    expect(m.text).toContain("completes today");
    expect(m.text).toContain("Friday, 20 November 2026");
    expect(m.text).toMatch(/\d+ \S+.* \d{4} AH/);
    expect(m.text).toContain("turn them off in Settings");
  });
});

describe("lead reminder subject", () => {
  const subject = (daysLeft: number) =>
    reminderEmailMessage({
      to: "a@b.c",
      name: "Yusuf",
      dueDay: "2026-11-20",
      due: { kind: "week", daysLeft },
      calendar: "tabular",
      link: "https://m.app/year",
      locale: "en",
    }).subject;

  it("counts the real days left", () => {
    expect(subject(7)).toBe("Your zakat year closes in 7 days");
    expect(subject(3)).toBe("Your zakat year closes in 3 days");
    expect(subject(1)).toBe("Your zakat year closes tomorrow");
  });
});
