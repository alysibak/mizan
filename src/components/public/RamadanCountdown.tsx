"use client";

import Link from "next/link";
import { useHydrated } from "@/lib/client-store";
import { ramadanStatus } from "@/lib/hijri";
import { hawlCalendar } from "@/lib/ics";
import { track } from "@/lib/analytics";
import ReminderButton from "@/components/ReminderButton";
import { LOCALE_INFO, fmt, localePath, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages/en";

const DAY = 86_400_000;

/** How a language marks a Hijri year, where the browser's own word is not the one people use. */
const HIJRI_ERA: Partial<Record<Locale, string>> = {
  // Browsers say "যুগ" (era); Bengali readers write "হিজরি".
  bn: "হিজরি",
};

/** Today in the Islamic calendar, in the page's language, where the browser can say it. */
function hijriToday(today: Date, locale: Locale): string | null {
  try {
    const parts = new Intl.DateTimeFormat(LOCALE_INFO[locale].intl, {
      calendar: "islamic-umalqura",
      dateStyle: "long",
      timeZone: "UTC",
    }).formatToParts(today);
    const era = HIJRI_ERA[locale];
    return parts.map((p) => (p.type === "era" && era ? era : p.value)).join("");
  } catch {
    return null;
  }
}

/**
 * Today's Islamic date and how far off Ramadan is (or which day of it this
 * is), since many people give their zakat in Ramadan. Worked out in the
 * browser, so a page built once still counts from today.
 */
export default function RamadanCountdown({
  m,
  reminders,
  locale,
  className = "",
  planLink = true,
  inEnglish = "",
  compact = false,
}: {
  m: Messages["ramadan"];
  /** Reminders that pop up on the phone. */
  reminders: Messages["common"]["reminders"];
  locale: Locale;
  className?: string;
  /** Link to the Ramadan giving page (not on that page itself). */
  planLink?: boolean;
  /** Marks that link as English on pages in other languages. */
  inEnglish?: string;
  /** One line and one button, as on the home page. */
  compact?: boolean;
}) {
  const hydrated = useHydrated();
  if (!hydrated) return null;

  const intl = LOCALE_INFO[locale].intl;
  const now = new Date();
  const today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const status = ramadanStatus(today);
  const date = (d: Date) => d.toLocaleDateString(intl, { dateStyle: "long", timeZone: "UTC" });
  const when = new Intl.RelativeTimeFormat(intl, { numeric: "auto" }).format(status.daysUntil, "day");
  const hijri = hijriToday(today, locale);
  const reminderDay = new Date(status.start.getTime() - 7 * DAY);

  function calendarFile() {
    const ics = hawlCalendar({
      dueDay: reminderDay.toISOString().slice(0, 10),
      calendarLabel: "lunar",
      summary: m.reminderSummary,
      description: `${m.reminderBody} ${new URL(localePath(locale, "/guide"), window.location.origin)}`,
    });
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "ramadan-reminder.ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  // On Android, the file's one day through Google Calendar's link instead.
  const googleEvent = () => ({
    title: m.reminderSummary,
    day: reminderDay.toISOString().slice(0, 10),
    details: `${m.reminderBody} ${new URL(localePath(locale, "/guide"), window.location.origin)}`,
  });

  // A week before Ramadan: on the phone where it can, else in the calendar.
  const remind = (className: string) => (
    <ReminderButton
      want={{ ramadan: true }}
      locale={locale}
      labels={reminders}
      calendar={calendarFile}
      google={{ event: googleEvent }}
      onText={reminders.phoneRamadan}
      onRemind={(via) => track("Reminder", { via: via === "phone" ? "phone-ramadan" : "ramadan" })}
      className={className}
    >
      {m.remind}
    </ReminderButton>
  );

  if (compact) {
    return (
      <div className={"flex flex-wrap items-center gap-x-4 gap-y-2 border border-brass/50 bg-paper/80 px-4 py-3 " + className}>
        <p className="min-w-[13rem] flex-1 text-base text-ink">
          {status.eidDay
            ? m.eid
            : status.inRamadan
              ? fmt(m.during, { day: status.day ?? 1, date: date(status.eid) })
              : fmt(m.before, { year: status.hijriYear, date: date(status.start), when })}
        </p>
        {status.inRamadan || status.eidDay ? (
          <Link href={localePath(locale, "/zakat-al-fitr")} className="btn-ghost">
            {m.fitrLink}
          </Link>
        ) : status.daysUntil > 7 ? (
          remind("btn-ghost")
        ) : null}
      </div>
    );
  }

  return (
    <div className={"border border-brass/50 bg-paper/80 px-4 py-3 text-sm " + className}>
      <p className="text-ink">
        {hijri ? `${fmt(m.today, { date: hijri })} ` : null}
        {status.eidDay
          ? m.eid
          : status.inRamadan
            ? fmt(m.during, { day: status.day ?? 1, date: date(status.eid) })
            : fmt(m.before, { year: status.hijriYear, date: date(status.start), when })}
      </p>
      {status.eidDay ? null : <p className="mt-1 text-sage">{status.inRamadan ? m.duringHint : m.hint}</p>}
      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
        {status.inRamadan || status.eidDay ? (
          <Link href={localePath(locale, "/zakat-al-fitr")} className="inline-flex min-h-[44px] items-center font-medium text-pine hover:underline">
            {m.fitrLink}
          </Link>
        ) : status.daysUntil > 7 ? (
          remind("inline-flex min-h-[44px] items-center font-medium text-pine underline-offset-2 hover:underline")
        ) : null}
        {planLink ? (
          <Link href="/ramadan" className="inline-flex min-h-[44px] items-center font-medium text-pine hover:underline">
            {m.plan}
            {inEnglish}
          </Link>
        ) : null}
      </div>
    </div>
  );
}
