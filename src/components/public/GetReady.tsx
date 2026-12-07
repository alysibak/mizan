"use client";

import { useState, useSyncExternalStore } from "react";
import { IconBank, IconCash, IconNecklace, IconOwed, IconReceipt } from "@/components/icons";
import type { Messages } from "@/i18n/messages/en";
import { CALC_STORAGE_KEY, draftIsEmpty, parseDraft } from "@/lib/calculator";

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
 * What to have near you before the first question: pictures and tick boxes,
 * so nobody has to stop halfway to look for a bank app or a bracelet. Shown
 * to someone starting from the home page for the first time; the guide
 * follows once they are ready. Nothing ticked is kept.
 */
export default function GetReady({ m, children }: { m: Messages["guide"]["ready"]; children: React.ReactNode }) {
  const first = useSyncExternalStore(noSubscribe, firstStart, () => false);
  const [ready, setReady] = useState(false);
  const [ticked, setTicked] = useState<Set<number>>(new Set());

  if (!first || ready) return <>{children}</>;

  return (
    <section className="card p-5 sm:p-8" aria-labelledby="get-ready">
      <h2 id="get-ready" className="font-serif text-2xl leading-snug text-ink sm:text-3xl">
        {m.title}
      </h2>
      <ul className="mt-5 space-y-2">
        {m.items.map((item, i) => {
          const Icon = ICONS[i] ?? IconCash;
          const on = ticked.has(i);
          return (
            <li key={item}>
              <label
                className={
                  "flex min-h-[56px] cursor-pointer items-center gap-4 border px-4 py-3 transition " +
                  (on ? "border-pine bg-pine/10" : "border-mist bg-surface")
                }
              >
                <input
                  type="checkbox"
                  className="h-5 w-5 accent-pine"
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
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-pine/30 bg-pine/5 text-pine"
                  aria-hidden
                >
                  <Icon className="h-5 w-5" />
                </span>
                <span className="text-base text-ink">{item}</span>
              </label>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-base text-sage">{m.guess}</p>
      <button type="button" className="btn-primary mt-6 w-full px-6 py-4 text-lg sm:w-auto" onClick={() => setReady(true)}>
        {m.go}
      </button>
    </section>
  );
}
