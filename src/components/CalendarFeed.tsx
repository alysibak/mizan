"use client";

import { useState } from "react";
import { usePlatform } from "@/components/CalendarButton";
import { sendJson } from "@/lib/client-fetch";
import { useAppText } from "@/components/AppText";
import { googleSubscribeUrl } from "@/lib/google-calendar";

/** A private calendar subscription for the hawl day, with a reminder. */
export default function CalendarFeed({ enabled }: { enabled: boolean }) {
  const { t } = useAppText();
  const c = t.settings.calendar;
  const platform = usePlatform();
  const [on, setOn] = useState(enabled);
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    setBusy(true);
    setError(null);
    const res = await sendJson<{ url: string }>("/api/account/calendar-feed", "POST", undefined, c.couldNotMake);
    setBusy(false);
    if (!res.ok) return setError(res.error);
    setUrl(res.data.url);
    setOn(true);
  }

  async function remove() {
    setBusy(true);
    setError(null);
    const res = await sendJson("/api/account/calendar-feed", "DELETE", undefined, c.couldNotTurnOff);
    setBusy(false);
    if (!res.ok) return setError(res.error);
    setUrl(null);
    setOn(false);
  }

  const webcal = url?.replace(/^https?:/, "webcal:");

  return (
    <section className="space-y-3">
      <h2 className="text-base font-semibold text-ink">{c.title}</h2>
      <p className="text-base text-sage">{c.body}</p>
      {url ? (
        <div className="space-y-3">
          <p className="text-base font-semibold text-ink">{c.yourLink}</p>
          <p dir="ltr" className="select-all break-all text-start font-mono text-sm text-ink">
            {url}
          </p>
          <div className="flex flex-wrap gap-3">
            <a href={webcal} className="btn-primary">
              {c.subscribe}
            </a>
            {/* Google Calendar adds a calendar from its link only in a
                browser on a computer, not in its phone apps. */}
            {platform === "computer" ? (
              <a href={googleSubscribeUrl(url)} target="_blank" rel="noopener noreferrer" className="btn-ghost">
                {c.google}
              </a>
            ) : null}
            <button
              type="button"
              className="btn-ghost"
              onClick={() => void navigator.clipboard?.writeText(url).catch(() => {})}
            >
              {c.copy}
            </button>
          </div>
          {platform === "android" ? (
            <p className="text-sm text-sage">{c.androidHow}</p>
          ) : null}
        </div>
      ) : null}
      {/* Each button takes a line of its own before a long word in it breaks (large text, a small phone). */}
      <div className="flex flex-wrap gap-3 [&>button]:text-center [&>button]:[overflow-wrap:anywhere]">
        {!url && (
          <button type="button" className="btn-ghost" onClick={create} disabled={busy}>
            {on ? c.newLink : c.turnOn}
          </button>
        )}
        {on && (
          <button type="button" className="btn-ghost" onClick={remove} disabled={busy}>
            {c.turnOff}
          </button>
        )}
      </div>
      {on && !url ? <p className="text-sm text-sage">{c.on}</p> : null}
      {error && (
        <p className="text-base text-danger" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
