import { describe, expect, it } from "vitest";
import { GUIDE_KEY, RETURNING_SCRIPT, isReturning, parseGuideState, stoppedPartWay } from "./guide-state";

const kept = (v: unknown) => JSON.stringify(v);

describe("parseGuideState", () => {
  it("reads back what the guide kept", () => {
    expect(
      parseGuideState(kept({ at: "bank", n: 3, total: 5, have: ["cash", "bank"], also: ["shop"], guessed: ["cash"] })),
    ).toEqual({ at: "bank", n: 3, total: 5, have: ["cash", "bank"], also: ["shop"], guessed: ["cash"] });
  });

  it("keeps the answer as a place to come back to", () => {
    expect(parseGuideState(kept({ at: "result", have: [] }))?.at).toBe("result");
  });

  it("drops what it does not know, and repeats", () => {
    expect(
      parseGuideState(kept({ at: "cash", have: ["cash", "cash", "yacht", 3], also: ["moon"], guessed: ["debts", "toString"] })),
    ).toEqual({ at: "cash", n: 1, total: 1, have: ["cash"], also: [], guessed: ["debts"] });
  });

  it("keeps the step count sensible", () => {
    expect(parseGuideState(kept({ at: "cash", n: 4, total: 2 }))).toMatchObject({ n: 4, total: 4 });
    expect(parseGuideState(kept({ at: "cash", n: -1, total: 99 }))).toMatchObject({ n: 1, total: 1 });
    expect(parseGuideState(kept({ at: "cash", n: 2.5, total: "5" }))).toMatchObject({ n: 1, total: 1 });
  });

  it("is nothing for nothing, or nonsense", () => {
    expect(parseGuideState(null)).toBeNull();
    expect(parseGuideState("")).toBeNull();
    expect(parseGuideState("{not json")).toBeNull();
    expect(parseGuideState("[]")).toBeNull();
    expect(parseGuideState("null")).toBeNull();
    expect(parseGuideState(kept({ at: "somewhere" }))).toBeNull();
    expect(parseGuideState(kept({ have: ["cash"] }))).toBeNull();
  });
});

describe("isReturning", () => {
  const at = (step: string) => parseGuideState(kept({ at: step }));

  it("is true with figures, wherever the guide is", () => {
    expect(isReturning(null, true)).toBe(true);
    expect(isReturning(at("have"), true)).toBe(true);
  });

  it("is true part way through the questions", () => {
    expect(isReturning(at("cash"), false)).toBe(true);
    expect(isReturning(at("nisab"), false)).toBe(true);
  });

  it("is false for someone new, who only looked at the first screen, or whose figures are gone", () => {
    expect(isReturning(null, false)).toBe(false);
    expect(isReturning(at("have"), false)).toBe(false);
    // An answer with nothing behind it: cleared, or moved into an account.
    expect(isReturning(at("result"), false)).toBe(false);
  });
});

describe("stoppedPartWay", () => {
  it("is true only between the first screen and the answer", () => {
    expect(stoppedPartWay(parseGuideState(kept({ at: "debts" })))).toBe(true);
    expect(stoppedPartWay(parseGuideState(kept({ at: "have" })))).toBe(false);
    expect(stoppedPartWay(parseGuideState(kept({ at: "result" })))).toBe(false);
    expect(stoppedPartWay(null)).toBe(false);
  });
});

describe("RETURNING_SCRIPT", () => {
  // The script the root layout runs before the first paint, run here against
  // a stand-in for the browser.
  function run(store: Record<string, string>, cookie = ""): boolean {
    const classes = new Set<string>();
    const localStorage = { getItem: (k: string) => store[k] ?? null };
    const document = { cookie, documentElement: { classList: { add: (c: string) => classes.add(c) } } };
    new Function("localStorage", "document", RETURNING_SCRIPT)(localStorage, document);
    return classes.has("returning");
  }
  const draft = (patch: object) => kept({ v: 1, amounts: {}, grams: {}, debts: "", ...patch });

  it("reads the guide's own key", () => {
    expect(RETURNING_SCRIPT).toContain(GUIDE_KEY);
  });

  it("marks someone with figures, or part way through the guide", () => {
    expect(run({ "mizan-calculator-v1": draft({ amounts: { cash: "2000" } }) })).toBe(true);
    expect(run({ "mizan-calculator-v1": draft({ grams: { gold: "10" } }) })).toBe(true);
    expect(run({ "mizan-calculator-v1": draft({ debts: "300" }) })).toBe(true);
    expect(run({ [GUIDE_KEY]: kept({ at: "bank" }) })).toBe(true);
    expect(run({ [GUIDE_KEY]: kept({ at: "result" }), "mizan-calculator-v1": draft({ amounts: { bank: "900" } }) })).toBe(
      true,
    );
  });

  it("marks someone signed in, and only by the exact hint", () => {
    expect(run({}, "mizan_signed_in=1")).toBe(true);
    expect(run({}, "theme=dark; mizan_signed_in=1; lang=en")).toBe(true);
    expect(run({}, "mizan_signed_in=0")).toBe(false);
    expect(run({}, "not_mizan_signed_in=1")).toBe(false);
  });

  it("leaves someone new alone", () => {
    expect(run({})).toBe(false);
    expect(run({ "mizan-calculator-v1": draft({ amounts: { cash: "" } }) })).toBe(false);
    expect(run({ "mizan-calculator-v1": draft({ amounts: { cash: "0" } }) })).toBe(false);
    expect(run({ [GUIDE_KEY]: kept({ at: "have" }) })).toBe(false);
    expect(run({ [GUIDE_KEY]: kept({ at: "result" }) })).toBe(false);
  });

  it("never throws, whatever is kept", () => {
    expect(run({ [GUIDE_KEY]: "{broken", "mizan-calculator-v1": "also broken" })).toBe(false);
  });
});
