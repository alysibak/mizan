/**
 * Closing the year, step by step: the few things to do on the zakat day.
 * Each step's name is in the account's words (`t.closeYear.steps`).
 */

export const RECKONING_STEPS = [
  { id: "forgotten", n: 1, href: "/tools/forgotten" },
  { id: "envelopes", n: 2, href: "/tools/envelopes" },
  { id: "freeze", n: 3, href: "/year#freeze-year" },
] as const;

export type ReckoningStepId = (typeof RECKONING_STEPS)[number]["id"];

export function reckoningStep(id: ReckoningStepId) {
  const i = RECKONING_STEPS.findIndex((s) => s.id === id);
  const step = RECKONING_STEPS[i]!;
  const prev = i > 0 ? RECKONING_STEPS[i - 1]! : null;
  const next = i < RECKONING_STEPS.length - 1 ? RECKONING_STEPS[i + 1]! : null;
  return { step, prev, next, index: i, total: RECKONING_STEPS.length };
}
