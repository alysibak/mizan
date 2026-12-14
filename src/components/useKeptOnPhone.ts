"use client";

import { CALC_STORAGE_KEY, draftIsEmpty, parseDraft } from "@/lib/calculator";
import { useHydrated, useStoredValues } from "@/lib/client-store";
import { MY_KEY } from "@/lib/my-zakat";
import { PHONE_KEYS } from "@/lib/phone-features";

const KEYS = [...PHONE_KEYS, CALC_STORAGE_KEY, MY_KEY];

/**
 * Whether this phone keeps anything yet: figures, a zakat day, or what one
 * of the other tools remembers. False while the page is first drawn.
 */
export function useKeptOnPhone(): boolean {
  const hydrated = useHydrated();
  const read = useStoredValues(KEYS);
  if (!hydrated) return false;
  const draft = parseDraft(read(CALC_STORAGE_KEY));
  return PHONE_KEYS.some((k) => read(k)) || Boolean(read(MY_KEY)) || (draft !== null && !draftIsEmpty(draft));
}
