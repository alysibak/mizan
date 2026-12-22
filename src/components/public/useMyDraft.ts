"use client";

import { useMetalPrices } from "@/components/public/useMetalPrices";
import { useTodaysRates } from "@/components/public/useTodaysRates";
import {
  CALC_STORAGE_KEY,
  computeDraft,
  draftInMark,
  draftIsEmpty,
  emptyDraft,
  parseDraft,
  readerMark,
  withPrices,
  type CalcDraft,
  type CalcOutcome,
} from "@/lib/calculator";
import { readStoredValue, setStoredValue, useHydrated, useStoredValue } from "@/lib/client-store";

export interface MyDraft {
  /** The figures, priced at today's metal prices unless the visitor typed their own. */
  draft: CalcDraft;
  outcome: CalcOutcome;
  /** Whether anything has been entered yet. */
  started: boolean;
  /** Money in another currency is left out of the answer: its rate could not be had. */
  ratesMissing: boolean;
  /** Change some figures; every page reading them follows. */
  update: (change: Partial<CalcDraft> | ((draft: CalcDraft) => CalcDraft)) => void;
}

/**
 * One person's own wealth, as one set of figures shared by the calculator,
 * the step-by-step guide, the shop page, the family page, and My zakat, so
 * nothing is entered twice or counted twice. `intl` is the page's number
 * format: figures typed on a page in another language are written its way.
 */
export function useMyDraft(fallbackCurrency: string, intl: string): MyDraft {
  const mark = readerMark(intl);
  const read = (raw: string | null) => {
    const kept = parseDraft(raw);
    return kept && draftInMark(kept, mark);
  };
  const stored = read(useStoredValue(CALC_STORAGE_KEY));
  const base = stored ?? emptyDraft(fallbackCurrency, mark);
  const prices = useMetalPrices(base.currency);
  // Prices the visitor typed are theirs; otherwise today's are used.
  const typed = Boolean(base.goldPrice || base.silverPrice) && !base.pricesAsOf;
  const today = !typed && prices.gold !== null && prices.silver !== null ? { gold: prices.gold, silver: prices.silver } : null;
  const draft: CalcDraft = today ? withPrices(base, { ...today, asOf: base.pricesAsOf }) : base;

  const update: MyDraft["update"] = (change) => {
    // Read afresh, so two quick edits do not overwrite each other.
    const current = read(readStoredValue(CALC_STORAGE_KEY)) ?? base;
    const changed = typeof change === "function" ? change(current) : { ...current, ...change };
    // Today's prices are kept with the figures, but only in the currency they are in.
    const next =
      today && changed.currency === base.currency
        ? withPrices(changed, { ...today, asOf: new Date().toISOString() })
        : changed;
    setStoredValue(CALC_STORAGE_KEY, JSON.stringify(next));
  };
  const ratesLooked = useTodaysRates(base, useHydrated(), update);

  const outcome = computeDraft(draft);
  return {
    draft,
    outcome,
    started: Boolean(stored) && !draftIsEmpty(base),
    ratesMissing: outcome.needsRates && ratesLooked,
    update,
  };
}
