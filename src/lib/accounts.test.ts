import { describe, expect, it } from "vitest";
import { accountKind, accountZakatable, accountsFor, methodOf, type AccountFigures } from "./accounts";
import { computeDraft, draftLines, emptyDraft, parseDraft } from "./calculator";

const figures = (f: Partial<AccountFigures>): AccountFigures => ({
  balance: 10_000,
  method: "full",
  cost: null,
  cash: 0,
  contributions: 0,
  ...f,
});

describe("registered accounts", () => {
  it("gives each country its own accounts", () => {
    expect(accountsFor("cad").map((a) => a.key)).toEqual(["rrsp", "tfsa", "resp"]);
    expect(accountsFor("USD").map((a) => a.key)).toEqual(["k401", "ira", "roth"]);
    expect(accountsFor("GBP").map((a) => a.key)).toEqual(["workplace", "sipp"]);
    expect(accountsFor("PKR")).toEqual([]);
  });

  it("counts an RRSP after the withdrawal tax unless told otherwise", () => {
    const rrsp = accountKind("rrsp");
    expect(methodOf(rrsp, undefined)).toBe("accessible");
    expect(accountZakatable(rrsp, figures({ method: "accessible" }), 0.25)).toBe(7_000);
    expect(accountZakatable(rrsp, figures({ method: "accessible", cost: 0.25 }), 0.25)).toBe(7_500);
    expect(accountZakatable(rrsp, figures({ method: "full" }), 0.25)).toBe(10_000);
    expect(accountZakatable(rrsp, figures({ method: "locked" }), 0.25)).toBe(0);
  });

  it("counts a TFSA like savings, or by the fund's mix", () => {
    const tfsa = accountKind("tfsa");
    expect(methodOf(tfsa, undefined)).toBe("full");
    expect(accountZakatable(tfsa, figures({ method: "full" }), 0.25)).toBe(10_000);
    // 20% cash in full, 80% shares at a quarter: 2,000 + 2,000.
    expect(accountZakatable(tfsa, figures({ method: "fund", cash: 0.2 }), 0.25)).toBe(4_000);
  });

  it("counts only an RESP's contributions, never more than the balance", () => {
    const resp = accountKind("resp");
    expect(accountZakatable(resp, figures({ method: "contributions", contributions: 6_000 }), 0.25)).toBe(6_000);
    expect(accountZakatable(resp, figures({ method: "contributions", contributions: 60_000 }), 0.25)).toBe(10_000);
  });

  it("counts a 401(k) at what is left after the penalty and tax, and a Roth's contributions in full", () => {
    expect(accountZakatable(accountKind("k401"), figures({ method: "accessible" }), 0.25)).toBe(6_800);
    // 6,000 put in, in full; 4,000 of earnings less 10%.
    expect(
      accountZakatable(accountKind("roth"), figures({ method: "contributions", contributions: 6_000 }), 0.25),
    ).toBe(9_600);
  });

  it("counts nothing on a UK pension until it can be drawn, or the fund's zakatable share", () => {
    const workplace = accountKind("workplace");
    expect(methodOf(workplace, undefined)).toBe("locked");
    expect(accountZakatable(workplace, figures({ method: "locked" }), 0.25)).toBe(0);
    expect(accountZakatable(workplace, figures({ method: "fund", cash: 0.1 }), 0.25)).toBe(3_250);
    // A method the account does not offer falls back to its usual one.
    expect(methodOf(workplace, { method: "contributions" })).toBe("locked");
    expect(accountZakatable(workplace, figures({ method: "accessible" }), 0.25)).toBe(0);
  });

  it("puts each account on its own line of the calculator, in its currency only", () => {
    const cad = { ...emptyDraft("CAD", "."), accounts: { rrsp: { balance: "10000" }, tfsa: { balance: "5000" } } };
    const lines = draftLines(cad);
    expect(lines.map((l) => [l.account, l.amount, l.amount * l.zakatablePortion])).toEqual([
      ["rrsp", 10_000, 7_000],
      ["tfsa", 5_000, 5_000],
    ]);
    expect(draftLines({ ...cad, currency: "PKR" })).toEqual([]);

    const priced = { ...cad, silverPrice: "1", amounts: { bank: "1000" } };
    expect(computeDraft(priced).result.grossZakatable).toBe(13_000);
  });

  it("keeps the accounts when the draft is stored and read back, and nothing it does not know", () => {
    const stored = JSON.stringify({
      ...emptyDraft("USD", "."),
      accounts: { roth: { balance: "9000", method: "contributions", contributions: "4000" }, bogus: { balance: "1" }, ira: { method: "wire it" } },
    });
    const back = parseDraft(stored)!;
    expect(back.accounts?.roth).toEqual({ balance: "9000", method: "contributions", cost: "", cash: "", contributions: "4000" });
    expect(back.accounts?.ira?.method).toBeNull();
    expect(back.accounts).not.toHaveProperty("bogus");
  });
});
