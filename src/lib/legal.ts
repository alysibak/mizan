// Who runs this deployment and how to reach them. Set in the environment so
// each self-hosted copy states its own operator, not someone else's.

export const LEGAL_UPDATED = "24 December 2026";

/** The operator's own name, when OPERATOR_NAME gives one; a page in any language words its absence itself. */
export function namedOperator(): string | null {
  return process.env.OPERATOR_NAME?.trim() || null;
}

export function operatorName(): string {
  return namedOperator() ?? "the operator of this Mizan service";
}

export function contactEmail(): string | null {
  return process.env.CONTACT_EMAIL?.trim() || null;
}
