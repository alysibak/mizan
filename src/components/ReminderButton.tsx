"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { localePath, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages/en";
import CalendarButton, { useAndroid } from "@/components/CalendarButton";
import { IconCheckCircle } from "@/components/icons";
import { useHydrated, useStoredValue } from "@/lib/client-store";
import type { GoogleEvent } from "@/lib/google-calendar";
import type { ZakatDay } from "@/lib/my-zakat";
import {
  parseReminders,
  pushKey,
  pushSupport,
  REMINDERS_KEY,
  turnOffReminders,
  turnOnReminders,
} from "@/lib/push-client";

export type ReminderWant = { ramadan: true } | { zakatDay: ZakatDay };

/**
 * "Remind me": a reminder that pops up on this phone where it can have one,
 * and the calendar where it cannot (or its owner said no). On Android, where
 * Google Calendar cannot open a calendar file, the calendar way is Google's
 * own add-event link, with the file as a smaller second choice
 * (CalendarButton). Once on, it says so, with a way to stop.
 */
export default function ReminderButton({
  want,
  locale,
  labels,
  calendar,
  google,
  onText,
  hint,
  onRemind,
  className,
  children,
}: {
  want: ReminderWant;
  locale: Locale;
  labels: Messages["common"]["reminders"];
  /** Download the calendar file. */
  calendar: () => void;
  /** The same reminder as one Google Calendar event, for Android; without it, Android gets the file too. */
  google?: {
    event: () => GoogleEvent;
    /** On the Google Calendar link, which has its own words. */
    icon?: ReactNode;
    /** In place of the calendar hint on Android, e.g. that the link holds only the next day. */
    hint?: ReactNode;
  };
  /** Said once the reminder is on, e.g. "Your phone will remind you on …". */
  onText: string;
  /** A line under the button before it is pressed: what each way will do. */
  hint?: { phone: string; calendar: string };
  /** Once it is set, either way: e.g. keeping today as the zakat day. Told which way it went. */
  onRemind?: (via: "phone" | "calendar") => void;
  className: string;
  children: ReactNode;
}) {
  const android = useAndroid();
  const hydrated = useHydrated();
  const stored = parseReminders(useStoredValue(REMINDERS_KEY));
  const on =
    hydrated &&
    ("ramadan" in want
      ? stored.ramadan
      : stored.zakatDay?.month === want.zakatDay.month && stored.zakatDay?.day === want.zakatDay.day);
  // Whether this site has reminders set up: null until known.
  const [keyed, setKeyed] = useState<boolean | null>(null);
  // Whether this phone can have a reminder from this site: null until known.
  const phone = !hydrated ? null : pushSupport() !== "ready" ? false : keyed;
  const [busy, setBusy] = useState(false);
  const [after, setAfter] = useState<"calendar" | "blocked" | "stopped" | null>(null);

  useEffect(() => {
    if (!hydrated || pushSupport() !== "ready") return;
    let live = true;
    void pushKey().then((key) => {
      if (live) setKeyed(Boolean(key));
    });
    return () => {
      live = false;
    };
  }, [hydrated]);

  async function press() {
    // A tap before the look is done waits for it (it is quick), rather than
    // giving a calendar file to a phone that can have a reminder.
    const canPush = phone ?? (pushSupport() === "ready" && Boolean(await pushKey()));
    if (canPush && Notification.permission !== "denied") {
      setBusy(true);
      const result = await turnOnReminders(want, locale);
      setBusy(false);
      if (result === "on") {
        onRemind?.("phone");
        setAfter(null);
        return;
      }
      setAfter(result === "blocked" ? "blocked" : "calendar");
    } else {
      setAfter(canPush ? "blocked" : "calendar");
    }
    // On Android the calendar way is Google Calendar's link, which now takes
    // this button's place for a tap: the file would not open there, and a tab
    // opened after the phone's question can be stopped as a pop-up.
    if (android && google) return;
    onRemind?.("calendar");
    calendar();
  }

  async function stop() {
    await turnOffReminders();
    setAfter("stopped");
  }

  if (on) {
    return (
      <div role="status">
        <p className="flex min-h-[44px] items-center gap-2 text-base font-medium text-pine">
          <IconCheckCircle className="h-5 w-5 shrink-0" />
          {labels.on}
        </p>
        <p className="text-sm text-sage">
          {onText}{" "}
          <button
            type="button"
            className="inline-flex min-h-[44px] items-center font-medium text-pine underline-offset-2 hover:underline"
            onClick={stop}
          >
            {labels.stop}
          </button>
        </p>
      </div>
    );
  }

  const calendarWay = after === "calendar" || after === "blocked" || phone !== true;
  const hintLine = hint ? <p className="mt-1.5 text-sm text-sage">{calendarWay ? hint.calendar : hint.phone}</p> : null;
  // Known to be the calendar (not only not yet known to be the phone).
  const googleWay = android && google && (phone === false || after === "calendar" || after === "blocked");
  return (
    <div>
      {googleWay ? (
        <CalendarButton
          className={className}
          icon={google.icon}
          label={children}
          onDownload={() => {
            onRemind?.("calendar");
            calendar();
          }}
          event={google.event}
          onGoogle={() => onRemind?.("calendar")}
          googleLabel={labels.google}
          fileLabel={labels.file}
          hint={hintLine}
          googleHint={google.hint}
        />
      ) : (
        <>
          <button type="button" className={className} onClick={press} disabled={busy}>
            {children}
          </button>
          {hintLine}
        </>
      )}
      {after === "blocked" ? <p className="mt-1.5 text-sm text-sage">{labels.blocked}</p> : null}
      {after === "stopped" ? (
        <p className="mt-1.5 text-sm text-sage" role="status">
          {labels.stopped}
        </p>
      ) : null}
      {after === "calendar" && hydrated && pushSupport() === "install-first" ? (
        <p className="mt-1.5 text-sm text-sage">
          <Link href={localePath(locale, "/phone")} className="font-medium text-pine underline underline-offset-2">
            {labels.installFirst}
          </Link>
        </p>
      ) : null}
    </div>
  );
}
