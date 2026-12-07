// The worked examples as a document for a scholar to read and sign. Written
// to docs/WORKED-EXAMPLES.md by `npm run examples:doc`; a test fails if that
// file falls behind the examples.
import { EXAMPLE_GOLD_PRICE, EXAMPLE_SILVER_PRICE, WORKED_EXAMPLES } from "./worked-examples";

export const WORKED_EXAMPLES_DOC = "docs/WORKED-EXAMPLES.md";
export const EXERCISES_DOC = "docs/ZAKAT-EXERCISES.md";

/**
 * The same examples as practice questions for a class (weekend school,
 * Islamic finance course, MSA study circle): the situations first, the
 * answers and reasons at the back.
 */
export function renderExercises(): string {
  const lines: string[] = [
    "# Zakat in practice: exercises",
    "",
    "Work out each one, then check the answers at the back. Prices are kept simple:",
    `gold at ${EXAMPLE_GOLD_PRICE} a gram and silver at ${EXAMPLE_SILVER_PRICE} a gram, so the silver nisab is 595`,
    "(612.36 in rupees and taka, by the tola) and the gold nisab 8,500. Zakat is 2.5% unless a question says otherwise.",
    "",
    "For teachers: these are Mizan's worked examples, checked against its calculator and awaiting a scholar's",
    "review. Where scholars differ, the answer gives Mizan's default and names the other views: a good place for",
    "discussion.",
    "",
  ];
  let group = "";
  WORKED_EXAMPLES.forEach((e, i) => {
    if (e.group !== group) {
      group = e.group;
      lines.push(`## ${group}`, "");
    }
    lines.push(`${i + 1}. ${e.situation}`, "");
  });
  lines.push("## Answers", "");
  WORKED_EXAMPLES.forEach((e, i) => {
    lines.push(`${i + 1}. **${e.answer}** ${e.why}`, "");
  });
  return lines.join("\n");
}

export function renderWorkedExamples(): string {
  const lines: string[] = [
    "# Mizan: worked examples for review",
    "",
    "Each example is a situation someone might bring, the answer Mizan gives, and the rule behind it.",
    "The answers are worked out by hand and checked against Mizan's code on every change",
    "(`src/content/worked-examples.test.ts`), so this document always matches the site.",
    "",
    `Prices are kept simple so the sums can be followed: gold at ${EXAMPLE_GOLD_PRICE} a gram and silver at ${EXAMPLE_SILVER_PRICE} a gram.`,
    "So the silver nisab is 595 (612.36 in rupees and taka, by the tola) and the gold nisab 8,500 (8,748 by the tola).",
    "",
    "**For the reviewer:** mark each example ✓ (agree), ✗ (disagree) or ~ (agree with a note), and add your note.",
    "Where you follow a different view from Mizan's default, say which, so the site can offer it.",
    "",
  ];
  let group = "";
  let n = 0;
  for (const e of WORKED_EXAMPLES) {
    if (e.group !== group) {
      group = e.group;
      lines.push(`## ${group}`, "");
    }
    n += 1;
    lines.push(
      `### ${n}. ${e.situation}`,
      "",
      `**Mizan's answer:** ${e.answer}`,
      "",
      `**Why:** ${e.why}`,
      "",
      "**Reviewer:** ☐ ✓ agree  ☐ ✗ disagree  ☐ ~ note: ______________________________",
      "",
    );
  }
  lines.push(
    "## Sign-off",
    "",
    "Reviewed by: ______________________________  Institution: ______________________________",
    "",
    "Date: ____________  Examples agreed: ____ of " + WORKED_EXAMPLES.length,
    "",
  );
  return lines.join("\n");
}
