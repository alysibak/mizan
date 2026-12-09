"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { describeDevice, type Platform } from "@/lib/device";
import { googleCalendarUrl, isAndroid, type GoogleEvent } from "@/lib/google-calendar";

const noopSubscribe = () => () => {};

/**
 * Which kind of device this is. Pages are the same static file for everyone,
 * so this is null while the page is first drawn and known after, in the
 * browser.
 */
export function usePlatform(): Platform | null {
  return useSyncExternalStore(
    noopSubscribe,
    () => (isAndroid(navigator) ? "android" : describeDevice(navigator.userAgent, navigator.maxTouchPoints).platform),
    () => null,
  );
}

/** Whether this is an Android phone: false until the page is drawn. */
export function useAndroid(): boolean {
  return usePlatform() === "android";
}

/** The smaller second choice under the main one. */
const FILE = "inline-flex min-h-[44px] items-center text-start text-sm font-medium text-pine underline-offset-2 hover:underline";

/**
 * A "Remind me" button. It downloads a calendar file, as it always has: an
 * iPhone opens it in Calendar, a computer in its calendar app. On Android,
 * where Google Calendar cannot open the file, the main button adds the event
 * in Google Calendar instead, in a new tab that Android hands to the Calendar
 * app, and the file becomes a smaller second choice.
 */
export default function CalendarButton({
  className,
  icon,
  label,
  onDownload,
  event,
  onGoogle,
  googleLabel = "Add to Google Calendar",
  fileLabel = "Or download the calendar file",
  hint,
  googleHint,
  wrapClassName = "",
}: {
  /** The main button's look, the same either way. */
  className: string;
  icon?: ReactNode;
  /** What the button says where it downloads the file. */
  label: ReactNode;
  onDownload: () => void;
  /** The event for Google Calendar, worked out only on Android; null for none. */
  event: (() => GoogleEvent) | null;
  /** As Google Calendar opens: what a download would also count or keep. */
  onGoogle?: () => void;
  googleLabel?: string;
  fileLabel?: string;
  /** A line under the main button, on every phone. */
  hint?: ReactNode;
  /** In place of `hint` on Android. */
  googleHint?: ReactNode;
  /** For the main button and the file together on Android, e.g. print:hidden. */
  wrapClassName?: string;
}) {
  const android = useAndroid();
  if (!android || !event) {
    return (
      <>
        <button type="button" className={className} onClick={onDownload}>
          {icon}
          {label}
        </button>
        {hint}
      </>
    );
  }
  return (
    <div className={"flex flex-col items-start " + wrapClassName}>
      <a href={googleCalendarUrl(event())} target="_blank" rel="noopener noreferrer" className={className} onClick={onGoogle}>
        {icon}
        {googleLabel}
      </a>
      {googleHint ?? hint}
      <button type="button" className={FILE} onClick={onDownload}>
        {fileLabel}
      </button>
    </div>
  );
}
