// Writes the worked examples out for a scholar to review. Run after changing
// an example in src/content/worked-examples.ts.
import { writeFileSync } from "fs";
import { EXERCISES_DOC, WORKED_EXAMPLES_DOC, renderExercises, renderWorkedExamples } from "../src/content/worked-examples-doc";

writeFileSync(WORKED_EXAMPLES_DOC, renderWorkedExamples());
writeFileSync(EXERCISES_DOC, renderExercises());
console.log(`Wrote ${WORKED_EXAMPLES_DOC} and ${EXERCISES_DOC}.`);
