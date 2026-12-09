"use client";

import CalendarButton from "@/components/CalendarButton";
import { hawlCalendar, hawlWords } from "@/lib/ics";

export default function HawlCalendarLink({
  dueDate,
}: {
  /** The hawl due day (YYYY-MM-DD), computed on the server in the user's calendar. */
  dueDate: string;
}) {
  function download() {
    const ics = hawlCalendar({ dueDay: dueDate, calendarLabel: "lunar" });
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
    const words = hawlWords("lunar");
    return { title: words.summary, day: dueDate, details: `${words.description} ${window.location.origin}/year` };
  }

  return (
    <CalendarButton
      className="btn-ghost text-sm"
      label="Add my zakat day to my calendar"
      onDownload={download}
      event={event}
      googleLabel="Add my zakat day to Google Calendar"
    />
  );
}
