"use client";

import { useState } from "react";
import { IconGlobe, IconHome, IconLand, IconUsers } from "@/components/icons";
import { fmt } from "@/i18n/config";

/** One picture for each step outwards: family, neighbours, town, the world. */
const ICONS = [IconUsers, IconHome, IconLand, IconGlobe];

/** Who to give to first, from nearest outwards. */
export function NearFirst({ steps }: { steps: readonly { title: string; detail: string }[] }) {
  return (
    <ol className="divide-y divide-mist border-y border-mist">
      {steps.map(({ title, detail }, i) => {
        const Icon = ICONS[i] ?? IconGlobe;
        return (
          <li key={title} className="flex items-center gap-4 py-3.5">
            <span className="w-4 shrink-0 font-serif text-xl leading-none text-brassDeep nums" aria-hidden>
              {i + 1}
            </span>
            <Icon className="h-7 w-7 shrink-0 text-pine" />
            <span>
              <span className="block text-base font-semibold text-ink">{title}</span>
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
      <ul className="divide-y divide-mist border-y border-mist">
        {words.questions.map((q, i) => {
          const on = ticked.has(i);
          return (
            <li key={q}>
              <label className="flex min-h-[56px] cursor-pointer items-center gap-3.5 py-3">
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
                <span className="text-base text-ink">{q}</span>
              </label>
            </li>
          );
        })}
      </ul>
      <p className={"mt-3 text-label font-semibold nums " + (all ? "text-gain" : "text-sage")} aria-live="polite">
        {all ? words.allGood : fmt(words.count, { ticked: ticked.size, total })}
      </p>
    </div>
  );
}
