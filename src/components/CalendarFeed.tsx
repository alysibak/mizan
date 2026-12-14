"use client";

import { useState } from "react";
import { sendJson } from "@/lib/client-fetch";
import { useAppText } from "@/components/AppText";

/** A private calendar subscription for the hawl day, with a reminder. */
export default function CalendarFeed({ enabled }: { enabled: boolean }) {
  const { t } = useAppText();
  const c = t.settings.calendar;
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
    <section className="card space-y-3 p-5">
      <h2 className="font-serif text-lg text-ink">{c.title}</h2>
      <p className="text-sm text-sage">{c.body}</p>
      {url ? (
        <div className="space-y-2 border border-pine/30 bg-pine/5 p-4">
          <p className="text-sm text-ink">{c.yourLink}</p>
          <p dir="ltr" className="select-all break-all text-start font-mono text-xs text-ink">
            {url}
          </p>
          <div className="flex flex-wrap gap-2">
            <a href={webcal} className="btn-primary">
              {c.subscribe}
            </a>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => void navigator.clipboard?.writeText(url).catch(() => {})}
            >
              {c.copy}
            </button>
          </div>
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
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
      {on && !url ? (
        <p className="text-xs text-sage">{c.on}</p>
      ) : null}
      {error && (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
