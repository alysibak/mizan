// Writes the worked examples out for a scholar to review. Run after changing
// an example in src/content/worked-examples.ts.
import { writeFileSync } from "fs";
import { WORKED_EXAMPLES_DOC, renderWorkedExamples } from "../src/content/worked-examples-doc";

writeFileSync(WORKED_EXAMPLES_DOC, renderWorkedExamples());
console.log(`Wrote ${WORKED_EXAMPLES_DOC}.`);
