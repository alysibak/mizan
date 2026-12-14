/**
 * Where someone is in the step-by-step guide, kept in their browser so that
 * coming back (from the home page, a link, or days later) opens the same
 * question, or their answer, with what they tapped and which amounts were
 * guesses. The figures themselves are the calculator's draft. Pure, so it is
 * unit-tested; the root layout reads the same key before the first paint.
 */

import { SIGNED_IN_HINT } from "./constants";

export const GUIDE_KEY = "mizan-guide-v1";

/** Every step, in order. The guide shows only those that apply. */
export const GUIDE_STEPS = [
  "have",
  "cash",
  "bank",
  "gold",
  "jewellery",
  "silver",
  "more",
  "debts",
  "nisab",
  "result",
] as const;
export type GuideStep = (typeof GUIDE_STEPS)[number];

/** The kinds of wealth asked about one step each, picked first as pictures. */
export const GUIDE_ASSETS = ["cash", "bank", "gold", "jewellery", "silver", "more"] as const;
export type GuideAsset = (typeof GUIDE_ASSETS)[number];

/** The rest of what someone may have, which other pages answer. */
export const GUIDE_ALSO = ["shop", "farm", "family", "interest", "missed"] as const;
export type GuideAlso = (typeof GUIDE_ALSO)[number];

/** The steps that ask for an amount someone may not know. */
export const GUIDE_UNSURE = [...GUIDE_ASSETS, "debts"] as const;
export type GuideUnsure = (typeof GUIDE_UNSURE)[number];

export interface GuideState {
  /** The step they were on. */
  at: GuideStep;
  /** Its place as the guide showed it ("Step n of total"), for the home page. */
  n: number;
  total: number;
  /** What they tapped on "What do you have?"; none means "ask about everything". */
  have: GuideAsset[];
  also: GuideAlso[];
  /** Amounts they said were guesses. */
  guessed: GuideUnsure[];
}

function only<T extends string>(v: unknown, allowed: readonly T[]): T[] {
  if (!Array.isArray(v)) return [];
  const out: T[] = [];
  for (const x of v) {
    if (typeof x === "string" && (allowed as readonly string[]).includes(x) && !out.includes(x as T)) out.push(x as T);
  }
  return out;
}

/** What this browser kept, checked piece by piece; null if there is nothing usable. */
export function parseGuideState(raw: string | null): GuideState | null {
  if (!raw) return null;
  let v: Record<string, unknown>;
  try {
    v = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  if (typeof v.at !== "string" || !(GUIDE_STEPS as readonly string[]).includes(v.at)) return null;
  const n = typeof v.n === "number" && Number.isInteger(v.n) && v.n >= 1 && v.n <= GUIDE_STEPS.length ? v.n : 1;
  const total =
    typeof v.total === "number" && Number.isInteger(v.total) && v.total >= n && v.total <= GUIDE_STEPS.length ? v.total : n;
  return {
    at: v.at as GuideStep,
    n,
    total,
    have: only(v.have, GUIDE_ASSETS),
    also: only(v.also, GUIDE_ALSO),
    guessed: only(v.guessed, GUIDE_UNSURE),
  };
}

/** Stopped part way through the questions (not on the first screen, not at the answer). */
export function stoppedPartWay(guide: GuideState | null): guide is GuideState {
  return guide !== null && guide.at !== "have" && guide.at !== "result";
}

/**
 * Whether someone has been here before with something to come back to:
 * figures entered, or the guide left part way through its questions. The
 * home page then greets them with their answer, or that question, instead
 * of the door for someone new. An answer with no figures behind it (cleared,
 * or moved into an account) is nothing to come back to.
 */
export function isReturning(guide: GuideState | null, hasFigures: boolean): boolean {
  return hasFigures || stoppedPartWay(guide);
}

/**
 * The same test as isReturning, as a script for the root layout to run before
 * the first paint, so a returning visitor never sees the door for someone new
 * flash up first. It can only guess at "figures entered" (any digit other
 * than 0 in the amounts, weights, debts or accounts); the page settles the
 * exact answer once it has loaded. Someone signed in is returning too: the
 * home page greets them and leads to their account.
 */
export const RETURNING_SCRIPT = `try{var s=localStorage,g=JSON.parse(s.getItem("${GUIDE_KEY}")||"null"),d=JSON.parse(s.getItem("mizan-calculator-v1")||"null");if((g&&typeof g.at==="string"&&g.at!=="have"&&g.at!=="result")||(d&&/[1-9]/.test(JSON.stringify([d.amounts,d.grams,d.debts,d.accounts,d.foreign])))||/(^|; )${SIGNED_IN_HINT}=1(;|$)/.test(document.cookie))document.documentElement.classList.add("returning")}catch(e){}`;
