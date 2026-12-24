import { describe, expect, it } from "vitest";
import { changedLines } from "./UpdateChange";

const labels = { own: "What you own", zakat: "Zakat this year" };

describe("what changed after Update your figures", () => {
  it("names each total that moved, before and now, what you own first", () => {
    expect(changedLines({ own: 28300, due: 707.5 }, { own: 29500, due: 737.5 }, labels)).toEqual([
      ["What you own", 28300, 29500],
      ["Zakat this year", 707.5, 737.5],
    ]);
  });

  it("leaves out a total that stayed the same", () => {
    // A debt changed: the whole is as it was, the zakat is not.
    expect(changedLines({ own: 28300, due: 707.5 }, { own: 28300, due: 692.5 }, labels)).toEqual([
      ["Zakat this year", 707.5, 692.5],
    ]);
  });

  it("says nothing when every figure was the same as before", () => {
    expect(changedLines({ own: 28300, due: 707.5 }, { own: 28300, due: 707.5 }, labels)).toEqual([]);
    // Less than a cent apart, from adding in floating point, is the same.
    expect(changedLines({ own: 0.1 + 0.2, due: 0 }, { own: 0.3, due: 0 }, labels)).toEqual([]);
  });
});
