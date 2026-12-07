import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import { WORKED_EXAMPLES } from "./worked-examples";
import { EXERCISES_DOC, WORKED_EXAMPLES_DOC, renderExercises, renderWorkedExamples } from "./worked-examples-doc";

// Each worked example's answer was worked out by hand. If one fails, a rule
// has changed: fix the code, or, if the change is meant, update the example
// and have it reviewed again.
describe("worked examples", () => {
  it("each has a unique id", () => {
    const ids = WORKED_EXAMPLES.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  for (const example of WORKED_EXAMPLES) {
    it(`${example.group}: ${example.situation}`, () => {
      const got = example.run();
      if (typeof example.expected === "number") {
        expect(got).toBeCloseTo(example.expected, 2);
      } else {
        expect(got).toBe(example.expected);
      }
    });
  }

  it("the review document matches them (npm run examples:doc)", () => {
    expect(readFileSync(WORKED_EXAMPLES_DOC, "utf8")).toBe(renderWorkedExamples());
    expect(readFileSync(EXERCISES_DOC, "utf8")).toBe(renderExercises());
  });
});
