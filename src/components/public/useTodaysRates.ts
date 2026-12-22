"use client";

import { useEffect, useState } from "react";
import { ratesNeeded, withRates, type CalcDraft } from "@/lib/calculator";

/** Today's rate from each currency into another, for those a free source answers. */
export async function todaysRates(from: string[], to: string): Promise<Record<string, number>> {
  const answers = await Promise.all(
    from.map(async (code) => {
      const res = await fetch(`/api/fx?from=${encodeURIComponent(code)}&to=${encodeURIComponent(to)}`).catch(() => null);
      const data = (await res?.json().catch(() => null)) as { rate?: number } | null;
      return [code, res?.ok && data?.rate && data.rate > 0 ? data.rate : 0] as const;
    }),
  );
  return Object.fromEntries(answers.filter(([, rate]) => rate > 0));
}

/**
 * Fills in today's rate for money kept in other currencies, when a page opens
 * and when the main currency changes: savings back home are never counted at
 * the old currency's rate, or left out. Only then, so a rate cleared to type
 * another stays clear. True once it has looked: a rate still missing has to
 * be typed.
 */
export function useTodaysRates(
  draft: CalcDraft,
  live: boolean,
  change: (apply: (draft: CalcDraft) => CalcDraft) => void,
): boolean {
  const { currency } = draft;
  const [looked, setLooked] = useState<string | null>(null);

  useEffect(() => {
    if (!live) return;
    let current = true;
    void todaysRates(ratesNeeded(draft), currency).then((rates) => {
      if (!current) return;
      if (Object.keys(rates).length) change((d) => withRates(d, currency, rates));
      setLooked(currency);
    });
    return () => {
      current = false;
    };
    // The draft as it was when the page opened or the currency changed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, currency]);

  return looked === currency;
}
