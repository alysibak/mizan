"use client";

import { useEffect, useState } from "react";
import { useHydrated } from "@/lib/client-store";
import { Money } from "@/components/home/Money";
import { withParts } from "@/i18n/app/formats";

/** What the figures came to before Update your figures: kept in this tab only, never in the address. */
const KEY = "mizan-update-before";
/** Older than this, it is left from another visit and says nothing. */
const FRESH_MS = 30 * 60 * 1000;

export interface Totals {
  /** What you own: every holding, before debts. */
  own: number;
  /** The zakat it all comes to. */
  due: number;
}

/** Kept by the walk-through as it finishes, for What I own to say how the figures changed. */
export function rememberBefore(before: Totals): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ own: before.own, due: before.due, at: Date.now() }));
  } catch {
    // Storage refused (private browsing): What I own then says only how many are up to date.
  }
}

function readBefore(): Totals | null {
  try {
    const v: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
    if (!v || typeof v !== "object") return null;
    const { own, due, at } = v as Record<string, unknown>;
    if (typeof own !== "number" || typeof due !== "number" || typeof at !== "number") return null;
    return Date.now() - at < FRESH_MS ? { own, due } : null;
  } catch {
    return null;
  }
}

/** The lines that changed, as [what, before, now]: what you own, then the zakat. */
export function changedLines(
  was: Totals,
  now: Totals,
  labels: { own: string; zakat: string },
): [string, number, number][] {
  const lines: [string, number, number][] = [
    [labels.own, was.own, now.own],
    [labels.zakat, was.due, now.due],
  ];
  return lines.filter(([, before, after]) => Math.abs(after - before) >= 0.005);
}

interface Props {
  now: Totals;
  currency: string;
  locale: string;
  /** `change` is "{from} → {to}", its arrow pointing the way the language reads. */
  labels: { own: string; zakat: string; change: string };
}

/**
 * Under "4 figures up to date": what the whole and the zakat came to before
 * and come to now, "What you own  $28,300 → $29,500". Only what changed, and
 * nothing when every figure was the same as before. Read once, then
 * forgotten, so a reload or a later visit says nothing.
 */
export default function UpdateChange(props: Props) {
  // The tab's storage is there only in the browser: nothing in the server's page.
  return useHydrated() ? <Change {...props} /> : null;
}

function Change({ now, currency, locale, labels }: Props) {
  const [was] = useState(readBefore);
  useEffect(() => {
    try {
      sessionStorage.removeItem(KEY);
    } catch {
      // Nothing kept.
    }
  }, []);
  const lines = was ? changedLines(was, now, labels) : [];
  if (lines.length === 0) return null;
  return (
    <dl className="mt-2 space-y-1 ps-7 text-sm">
      {lines.map(([what, before, after]) => (
        <div key={what} className="flex flex-wrap items-baseline gap-x-2">
          <dt className="text-sage">{what}</dt>
          <dd className="text-ink">
            {withParts(labels.change, {
              from: <Money amount={before} currency={currency} locale={locale} className="whitespace-nowrap" />,
              to: <Money amount={after} currency={currency} locale={locale} className="whitespace-nowrap font-semibold" />,
            })}
          </dd>
        </div>
      ))}
    </dl>
  );
}
