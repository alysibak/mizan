"use client";

import Link from "next/link";
import { FORGOTTEN_PROMPTS } from "@/lib/forgotten";
import { setStoredValue, useHydrated, useStoredValue } from "@/lib/client-store";
import ReckoningStepNav from "@/components/ReckoningStepNav";
import { useAppText } from "@/components/AppText";
import { fmt } from "@/i18n/config";
import { agoWords } from "@/lib/updated";

const KEY = "mizan-forgotten-checked";

function parseChecked(raw: string | null): Record<string, boolean> {
  try {
    const value = raw ? JSON.parse(raw) : {};
    return value && typeof value === "object" ? value : {};
  } catch {
    return {};
  }
}

export default function ForgottenWealthTool({ staleDays = null }: { staleDays?: number | null }) {
  const hydrated = useHydrated();
  const { t, intl } = useAppText();
  const k = t.closeYear;
  const number = (n: number) => new Intl.NumberFormat(intl).format(n);
  const raw = useStoredValue(KEY);
  const checked = parseChecked(raw);

  function toggle(id: string) {
    setStoredValue(KEY, JSON.stringify({ ...checked, [id]: !checked[id] }));
  }

  const done = FORGOTTEN_PROMPTS.filter((p) => checked[p.id]).length;

  if (!hydrated) return null;

  return (
    <div className="max-w-2xl">
      <header>
        <p className="eyebrow">{fmt(k.stepEyebrow, { n: number(1), total: number(3) })}</p>
        <h1 className="mt-1 font-serif text-h1 text-ink md:text-h1-lg">{k.steps.forgotten}</h1>
        <p className="mt-3 max-w-prose text-base text-sage">{fmt(k.forgotten.intro, { page: t.nav.assets })}</p>
      </header>

      {/* Figures months old make a zakat months old: bring them up to date first, then come back here. */}
      {staleDays !== null ? (
        <div className="mt-6 border-y border-mist py-4">
          <p id="forgotten-stale" className="text-base text-ink">
            {fmt(t.home.own.stale, { ago: agoWords(staleDays, intl) })}
          </p>
          <Link href="/assets/update?from=close" className="btn-primary mt-3 w-full sm:w-auto" aria-describedby="forgotten-stale">
            {t.home.own.update}
          </Link>
        </div>
      ) : null}

      <p className="mt-8 text-label font-semibold text-sage nums">
        {fmt(k.forgotten.done, { done: number(done), total: number(FORGOTTEN_PROMPTS.length) })}
      </p>

      {/* A checklist: each thing a line, its name the box's label, so the whole name ticks it. */}
      <ul className="mt-2 border-t border-mist">
        {FORGOTTEN_PROMPTS.map((prompt) => {
          // In the account's words; the English list keeps its own.
          const p = { ...prompt, ...k.forgotten.prompts[prompt.id] };
          const on = Boolean(checked[p.id]);
          return (
            <li key={p.id} className="flex gap-4 border-b border-mist py-4">
              <input
                id={`forgot-${p.id}`}
                type="checkbox"
                className="mt-0.5 h-6 w-6 shrink-0 cursor-pointer accent-pine"
                checked={on}
                onChange={() => toggle(p.id)}
              />
              <div className="min-w-0 flex-1">
                <label
                  htmlFor={`forgot-${p.id}`}
                  className={
                    "block cursor-pointer text-base font-semibold leading-snug " +
                    (on ? "text-sage line-through decoration-sage/60" : "text-ink")
                  }
                >
                  {p.label}
                </label>
                <p className="mt-1 text-sm text-sage">{p.hint}</p>
                {p.categoryHint && !on ? (
                  <Link
                    href={`/assets/new?category=${encodeURIComponent(p.categoryHint)}&label=${encodeURIComponent(p.label)}`}
                    className="mt-1 inline-flex min-h-[44px] items-center text-label font-semibold text-pine underline decoration-pine/40 decoration-1 underline-offset-[0.25em] hover:decoration-pine"
                  >
                    {k.forgotten.add}
                  </Link>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>

      <ReckoningStepNav current="forgotten" />
    </div>
  );
}
