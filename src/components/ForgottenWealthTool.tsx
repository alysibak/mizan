"use client";

import Link from "next/link";
import { FORGOTTEN_PROMPTS } from "@/lib/forgotten";
import { setStoredValue, useHydrated, useStoredValue } from "@/lib/client-store";
import ReckoningStepNav from "@/components/ReckoningStepNav";
import { useAppText } from "@/components/AppText";
import { fmt } from "@/i18n/config";

const KEY = "mizan-forgotten-checked";

function parseChecked(raw: string | null): Record<string, boolean> {
  try {
    const value = raw ? JSON.parse(raw) : {};
    return value && typeof value === "object" ? value : {};
  } catch {
    return {};
  }
}

export default function ForgottenWealthTool() {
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
    <div className="space-y-8">
      <header>
        <p className="eyebrow">{fmt(k.stepEyebrow, { n: number(1), total: number(3) })}</p>
        <h1 className="mt-1 font-serif text-3xl text-ink">{k.steps.forgotten}</h1>
        <p className="mt-2 max-w-xl text-base text-sage">{fmt(k.forgotten.intro, { page: t.nav.assets })}</p>
      </header>

      <p className="text-sm text-sage">
        {fmt(k.forgotten.done, { done: number(done), total: number(FORGOTTEN_PROMPTS.length) })}
      </p>

      <ul className="divide-y divide-mist border-y border-mist">
        {FORGOTTEN_PROMPTS.map((prompt) => {
          // In the account's words; the English list keeps its own.
          const p = { ...prompt, ...k.forgotten.prompts[prompt.id] };
          return (
          <li key={p.id} className="flex gap-4 py-5">
            <input
              type="checkbox"
              className="mt-1 h-4 w-4 accent-pine"
              checked={Boolean(checked[p.id])}
              onChange={() => toggle(p.id)}
              aria-label={p.label}
            />
            <div className="min-w-0 flex-1">
              <p
                className={
                  "font-serif text-lg " +
                  (checked[p.id] ? "text-sage line-through" : "text-ink")
                }
              >
                {p.label}
              </p>
              <p className="mt-1 text-sm text-sage">{p.hint}</p>
              {p.categoryHint && !checked[p.id] ? (
                <Link
                  href={`/assets/new?category=${encodeURIComponent(p.categoryHint)}&label=${encodeURIComponent(p.label)}`}
                  className="mt-2 inline-block text-sm text-pine hover:underline"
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
