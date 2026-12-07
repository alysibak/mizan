"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { IconBalance, IconBank, IconCash, IconCheckCircle, IconYear } from "@/components/icons";
import type { Messages } from "@/i18n/messages/en";
import { countStep } from "@/lib/analytics";

const FRAME_ICONS = [IconBank, IconCheckCircle, IconCash, IconBalance, IconYear];

/**
 * The home page's one door for someone new: a big Start button into the
 * guide (which opens with what to have ready), and "Show me how it works",
 * five pictures that play one after another, so the way is seen before it
 * is read.
 */
export default function StartCard({ m, href }: { m: Messages["landing"]["start"]; href: string }) {
  const [showing, setShowing] = useState(false);
  const [frame, setFrame] = useState(0);
  // The first step of the journey the admin page counts.
  useEffect(() => countStep("home"), []);

  useEffect(() => {
    if (!showing) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setFrame((f) => (f + 1) % m.frames.length), 1800);
    return () => window.clearInterval(timer);
  }, [showing, m.frames.length]);

  return (
    <div className="card p-5 sm:p-6">
      <Link
        href={href}
        onClick={() => countStep("typed")}
        className="btn-primary flex w-full items-center justify-center gap-3 px-6 py-4 text-lg"
      >
        {m.button}
        <span aria-hidden>→</span>
      </Link>
      <p className="mt-3 text-center text-base text-sage">{m.time}</p>
      <ul className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-pine">
        {m.promises.map((p) => (
          <li key={p} className="flex items-center gap-1.5">
            <IconCheckCircle className="h-4 w-4" />
            {p}
          </li>
        ))}
      </ul>
      <div className="mt-4 border-t border-mist pt-3 text-center">
        <button
          type="button"
          className="inline-flex min-h-[44px] items-center text-base font-medium text-pine underline-offset-2 hover:underline"
          aria-expanded={showing}
          onClick={() => {
            setFrame(0);
            setShowing((s) => !s);
          }}
        >
          {showing ? m.hide : m.show}
        </button>
      </div>
      {showing ? (
        <ol className="mt-3 grid gap-2 sm:grid-cols-5" aria-label={m.show}>
          {m.frames.map((text, i) => {
            const Icon = FRAME_ICONS[i] ?? IconCheckCircle;
            const lit = i === frame;
            return (
              <li
                key={text}
                aria-current={lit ? "step" : undefined}
                className={
                  "flex items-center gap-3 border px-3 py-3 transition sm:flex-col sm:text-center " +
                  (lit ? "border-pine bg-pine/10" : "border-mist bg-paper")
                }
              >
                <span
                  className={
                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-full border " +
                    (lit ? "border-pine bg-pine text-paper" : "border-pine/30 bg-pine/5 text-pine")
                  }
                  aria-hidden
                >
                  <Icon className="h-5 w-5" />
                </span>
                <span className="text-sm font-medium leading-snug text-ink">
                  <span className="text-sage">{i + 1}. </span>
                  {text}
                </span>
              </li>
            );
          })}
        </ol>
      ) : null}
    </div>
  );
}
