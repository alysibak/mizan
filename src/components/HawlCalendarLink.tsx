"use client";

import ReminderButton from "@/components/ReminderButton";
import { useAppText } from "@/components/AppText";
import { fmt, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages/en";
import { hawlCalendar, hawlWords } from "@/lib/ics";
import type { ZakatDay } from "@/lib/my-zakat";

/**
 * A reminder on the zakat day: one that pops up on this phone where it can,
 * and the calendar where it cannot (on Android, Google Calendar's link).
 */
export default function HawlCalendarLink({
  dueDate,
  zakatDay,
  next,
  locale = "en",
  labels,
  className = "btn-ghost text-sm",
}: {
  /** The hawl due day (YYYY-MM-DD), computed on the server in the user's calendar. */
  dueDate: string;
  /** The same day in the Islamic year, which the phone is reminded on each year. */
  zakatDay: ZakatDay;
  /** When the phone's next reminder comes, as a readable date. */
  next: string;
  locale?: Locale;
  labels: Messages["common"]["reminders"];
  /** How the button looks where it sits: a framed button, or a quiet line on the night panel. */
  className?: string;
}) {
  const { t } = useAppText();
  function download() {
    // In the account's language; the file escapes its words.
    const ics = hawlCalendar({ dueDay: dueDate, calendarLabel: "lunar", words: t.calendarFile });
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "mizan-hawl.ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
    // Revoking synchronously can cancel the download in Safari and Firefox.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // One day: on Android, the same event through Google Calendar's link.
  function event() {
    const words = hawlWords("lunar", t.calendarFile);
    return { title: words.summary, day: dueDate, details: `${words.description} ${window.location.origin}/year` };
  }

  return (
    <ReminderButton
      want={{ zakatDay }}
      locale={locale}
      labels={labels}
      calendar={download}
      google={{ event }}
      onText={fmt(labels.phoneDay, { date: next })}
      className={className}
    >
      {t.home.remind}
    </ReminderButton>
  );
}
