import type { AppMessages } from "@/i18n/app/en";
import { IconTick } from "@/components/icons";

export type CloseYearStep = "pay" | "freeze" | "roll" | "statement";

/** The steps in order, each with its word in `t.year.steps`. */
const STEPS = [
  { id: "pay", word: "give" },
  { id: "freeze", word: "close" },
  { id: "statement", word: "print" },
] as const;

/**
 * Where closing a year stands, in order: give what is left, close the year
 * (a copy is kept and the next year's count starts), print if wanted. The
 * way to each step is the page's own action, so this only shows the way.
 */
export default function CloseYearPath({ current, t }: { current: CloseYearStep; t: AppMessages }) {
  // Starting next year's count is part of closing it.
  const idx = STEPS.findIndex((s) => s.id === (current === "roll" ? "freeze" : current));
  return (
    <ol className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-label">
      {STEPS.map((s, i) => {
        const done = i < idx;
        const now = i === idx;
        return (
          <li key={s.id} className="flex items-center gap-3" aria-current={now ? "step" : undefined}>
            {/* Points the way the language reads. */}
            {i > 0 ? (
              <span className="inline-block text-sage rtl:-scale-x-100" aria-hidden>
                →
              </span>
            ) : null}
            <span className={"inline-flex items-center gap-1.5 " + (now ? "font-semibold text-ink" : done ? "text-ink" : "text-sage")}>
              {done ? <IconTick className="h-4 w-4 text-gain" /> : null}
              {t.year.steps[s.word]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
