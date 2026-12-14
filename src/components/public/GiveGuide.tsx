"use client";

import { useState } from "react";
import { IconGlobe, IconHome, IconLand, IconUsers } from "@/components/icons";
import { fmt } from "@/i18n/config";

/** One picture for each step outwards: family, neighbours, town, the world. */
const ICONS = [IconUsers, IconHome, IconLand, IconGlobe];

/** Who to give to first, from nearest outwards. */
export function NearFirst({ steps }: { steps: readonly { title: string; detail: string }[] }) {
  return (
    <ol className="space-y-2">
      {steps.map(({ title, detail }, i) => {
        const Icon = ICONS[i] ?? IconGlobe;
        return (
          <li key={title} className="flex items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-pine text-sm font-medium text-surface nums" aria-hidden>
              {i + 1}
            </span>
            <span
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-pine/30 bg-pine/5 text-pine"
              aria-hidden
            >
              <Icon className="h-6 w-6" />
            </span>
            <span>
              <span className="block text-base font-medium text-ink">{title}</span>
              <span className="block text-sm text-sage">{detail}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** Six questions to ask a charity, ticked off one by one. Nothing is kept. */
export function CharityQuestions({
  words,
}: {
  words: { questions: readonly string[]; allGood: string; count: string };
}) {
  const [ticked, setTicked] = useState<Set<number>>(new Set());
  const total = words.questions.length;
  const all = ticked.size === total;
  return (
    <div>
      <ul className="space-y-2">
        {words.questions.map((q, i) => {
          const on = ticked.has(i);
          return (
            <li key={q}>
              <label
                className={
                  "flex min-h-[52px] cursor-pointer items-center gap-3 border px-3 py-2 transition " +
                  (on ? "border-pine bg-pine/5" : "border-mist hover:border-sage")
                }
              >
                <input
                  type="checkbox"
                  className="h-5 w-5 shrink-0 accent-[rgb(var(--c-pine))]"
                  checked={on}
                  onChange={() =>
                    setTicked((old) => {
                      const next = new Set(old);
                      if (next.has(i)) next.delete(i);
                      else next.add(i);
                      return next;
                    })
                  }
                />
                <span className="text-sm text-ink">{q}</span>
              </label>
            </li>
          );
        })}
      </ul>
      <p className={"mt-3 text-sm font-medium nums " + (all ? "text-pine" : "text-sage")} aria-live="polite">
        {all ? words.allGood : fmt(words.count, { ticked: ticked.size, total })}
      </p>
    </div>
  );
}
