import { describe, it, expect } from "vitest";
import { fitrEach, parseFitr, zakatAlFitr } from "./fitr";

describe("zakatAlFitr", () => {
  it("multiplies the announced amount by each person", () => {
    expect(zakatAlFitr(5, 15)).toMatchObject({ valid: true, total: 75 });
    expect(zakatAlFitr(3, 13.335).total).toBe(40.01);
  });

  it("asks for whole people and a positive amount", () => {
    expect(zakatAlFitr(0, 15).valid).toBe(false);
    expect(zakatAlFitr(2.5, 15).valid).toBe(false);
    expect(zakatAlFitr(4, 0).valid).toBe(false);
    expect(zakatAlFitr(4, Number.NaN).valid).toBe(false);
  });
});

describe("fitrEach", () => {
  const each = (kept: object) => fitrEach(parseFitr(JSON.stringify({ people: "4", ...kept })));

  it("reads the amount with the mark it was typed with", () => {
    expect(each({ perPerson: "45.000", decimal: "," })).toBe(45_000);
    expect(each({ perPerson: "45,000", decimal: "." })).toBe(45_000);
    expect(each({ perPerson: "7,50", decimal: "," })).toBe(7.5);
  });

  it("still reads one kept before the mark was", () => {
    expect(each({ perPerson: "12.5" })).toBe(12.5);
    expect(fitrEach(parseFitr(null))).toBe(0);
  });
});
