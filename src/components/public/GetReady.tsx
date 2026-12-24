"use client";

import { useState, useSyncExternalStore } from "react";
import { IconBank, IconCash, IconNecklace, IconOwed, IconReceipt } from "@/components/icons";
import type { Messages } from "@/i18n/messages/en";
import { CALC_STORAGE_KEY, draftIsEmpty, parseDraft } from "@/lib/calculator";

/** A pictogram for each thing to have near you, in the order of `m.items`. */
const ICONS = [IconBank, IconCash, IconNecklace, IconOwed, IconReceipt];
const noSubscribe = () => () => {};

/** Arrived from the home page's Start button, with nothing worked out yet. */
function firstStart(): boolean {
  if (!new URLSearchParams(window.location.search).has("start")) return false;
  try {
    const draft = parseDraft(localStorage.getItem(CALC_STORAGE_KEY));
    return !draft || draftIsEmpty(draft);
  } catch {
    return true;
  }
}

/**
 * What to have near you, as a quiet list: a monoline pictogram and a line
 * for each. The home page shows it to read; the guide's first screen lets
 * each be ticked.
 */
export function ReadyList({ items, className = "" }: { items: readonly string[]; className?: string }) {
  return (
    <ul className={"space-y-3.5 " + className}>
      {items.map((item, i) => {
        const Icon = ICONS[i] ?? IconCash;
        return (
          <li key={item} className="flex items-start gap-3.5 text-base leading-snug text-ink">
            <Icon className="mt-px h-6 w-6 shrink-0 text-sage" />
            <span className="min-w-0">{item}</span>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * What to have near you before the first question, each to tick, so nobody
 * has to stop halfway to look for a bank app or a bracelet. Shown to someone
 * starting from the home page for the first time; the guide follows once
 * they are ready. Nothing ticked is kept.
 */
export default function GetReady({ m, children }: { m: Messages["guide"]["ready"]; children: React.ReactNode }) {
  const first = useSyncExternalStore(noSubscribe, firstStart, () => false);
  const [ready, setReady] = useState(false);
  const [ticked, setTicked] = useState<Set<number>>(new Set());

  if (!first || ready) return <>{children}</>;

  return (
    <section className="flex flex-col max-sm:flex-1" aria-labelledby="get-ready">
      <h2 id="get-ready" className="font-serif text-display-sm leading-tight text-ink sm:text-display">
        {m.title}
      </h2>
      <ul className="mt-6 border-b border-mist">
        {m.items.map((item, i) => {
          const Icon = ICONS[i] ?? IconCash;
          const on = ticked.has(i);
          return (
            <li key={item} className="border-t border-mist">
              <label className="flex min-h-[60px] cursor-pointer items-center gap-4 py-3">
                <input
                  type="checkbox"
                  className="h-5 w-5 shrink-0 accent-[rgb(var(--c-pine))]"
                  checked={on}
                  onChange={() =>
                    setTicked((t) => {
                      const next = new Set(t);
                      if (next.has(i)) next.delete(i);
                      else next.add(i);
                      return next;
                    })
                  }
                />
                <Icon className={"h-6 w-6 shrink-0 transition-colors " + (on ? "text-pine" : "text-sage")} />
                <span className="text-base leading-snug text-ink">{item}</span>
              </label>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-base text-sage">{m.guess}</p>
      {/* On a phone the button waits at the foot of the screen. */}
      <div className="min-h-8 flex-1 sm:hidden" aria-hidden />
      <div className="bottom-bar bottom-bar-inline -mx-gutter sm:mx-0 sm:mt-8">
        <button type="button" className="btn-primary w-full px-6 sm:w-auto sm:min-w-[12rem]" onClick={() => setReady(true)}>
          {m.go}
        </button>
      </div>
    </section>
  );
}
