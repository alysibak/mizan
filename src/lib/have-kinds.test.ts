import { describe, expect, it } from "vitest";
import { LOCALES } from "@/i18n/config";
import { messagesFor } from "@/i18n/messages";
import { CATEGORIES, type CategoryKey } from "./categories";
import { CALC_FIELDS, type CalcFieldKey } from "./calculator";
import { GUIDE_ALSO, GUIDE_ASSETS } from "./guide-state";
import {
  HAVE_KINDS,
  haveKind,
  haveNames,
  haveText,
  isGuideAlso,
  isGuideAsset,
  isHaveKind,
  kindForCategory,
} from "./have-kinds";

describe("the one list of what someone has", () => {
  it("is the guide's tiles, in the guide's order: its steps, then the pages that answer the rest", () => {
    expect(HAVE_KINDS.map((k) => k.value)).toEqual([...GUIDE_ASSETS, ...GUIDE_ALSO]);
  });

  it("gives each kind its own picture", () => {
    expect(new Set(HAVE_KINDS.map((k) => k.Icon)).size).toBe(HAVE_KINDS.length);
  });

  it("asks the guide about every field the calculator has a box for, once", () => {
    const asked = HAVE_KINDS.filter((k) => isGuideAsset(k.value)).flatMap((k) => k.fields);
    // A registered account and money in another currency are lines of their own, not boxes.
    const boxes = CALC_FIELDS.map((f) => f.key).filter((k): k is CalcFieldKey => k !== "account" && k !== "foreign");
    expect([...asked].sort()).toEqual([...boxes].sort());
  });

  it("adds each kind to the account as the calculator's field would be", () => {
    for (const kind of HAVE_KINDS) {
      for (const field of kind.fields) {
        const category = CALC_FIELDS.find((f) => f.key === field)!.category;
        expect(kind.categories, `${kind.value}: ${field}`).toContain(category);
      }
    }
  });

  it("reaches every one of the account's categories from a tile", () => {
    const reached = new Set(HAVE_KINDS.flatMap((k) => k.categories));
    expect([...reached].sort()).toEqual((Object.keys(CATEGORIES) as CategoryKey[]).sort());
  });

  it("points to a page for each kind the account keeps no line for", () => {
    for (const kind of HAVE_KINDS) {
      if (kind.categories.length === 0) expect(kind.href, kind.value).toMatch(/^\/[a-z-]+$/);
    }
    // The guide's answer links each of the rest to its page.
    for (const value of GUIDE_ALSO) expect(haveKind(value).href, value).not.toBeNull();
    for (const value of GUIDE_ASSETS) expect(haveKind(value).href, value).toBeNull();
  });

  it("puts each category under its own tile, and the rarer ones under Something else", () => {
    expect(kindForCategory("cash")).toBe("cash");
    expect(kindForCategory("bank")).toBe("bank");
    expect(kindForCategory("gold")).toBe("gold");
    expect(kindForCategory("jewellery")).toBe("jewellery");
    expect(kindForCategory("silver")).toBe("silver");
    for (const rare of ["receivables", "stocks_trading", "stocks_longterm", "crypto", "business_inventory", "pension", "other"]) {
      expect(kindForCategory(rare), rare).toBe("more");
    }
    expect(kindForCategory("not-a-category")).toBe("more");
  });

  it("tells the guide's steps from the pages that answer the rest", () => {
    expect(HAVE_KINDS.filter((k) => isGuideAsset(k.value)).map((k) => k.value)).toEqual([...GUIDE_ASSETS]);
    expect(HAVE_KINDS.filter((k) => isGuideAlso(k.value)).map((k) => k.value)).toEqual([...GUIDE_ALSO]);
    expect(isHaveKind("shop")).toBe(true);
    expect(isHaveKind("house")).toBe(false);
  });

  it("names every tile in every language, each differently, as the guide does", () => {
    for (const locale of LOCALES) {
      const m = messagesFor(locale);
      const names = haveNames(m);
      expect(Object.keys(names)).toEqual(HAVE_KINDS.map((k) => k.value));
      for (const [kind, name] of Object.entries(names)) expect(name.trim(), `${locale} ${kind}`).not.toBe("");
      expect(new Set(Object.values(names)).size, locale).toBe(HAVE_KINDS.length);
      // The guide's own words: its first tiles are the calculator's boxes.
      expect(names.cash).toBe(m.calc.fields.cash.label);
      expect(names.more).toBe(m.guide.have.more);
      expect(names.shop).toBe(m.guide.have.also.shop);
      // And the account links each page with the line the guide's answer uses.
      expect(haveText(m).pages).toEqual(m.guide.result.also);
    }
  });

  it("names them in English as the guide has always named them", () => {
    expect(haveNames(messagesFor("en"))).toEqual({
      cash: "Cash in hand",
      bank: "Money in the bank",
      gold: "Gold you keep as savings",
      jewellery: "Gold jewellery you wear",
      silver: "Silver you keep as savings",
      more: "Something else: shares, a business, money owed to you",
      shop: "A shop",
      farm: "Crops or farm animals",
      family: "Zakat for others in my family",
      interest: "Interest from a bank",
      missed: "Years I did not pay",
    });
  });
});
