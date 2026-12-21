import { describe, expect, it } from "vitest";
import {
  LOCALES,
  LOCALE_INFO,
  counted,
  fmt,
  isLocalizedPath,
  languageAlternates,
  localePath,
  splitLocale,
} from "./config";
import { messagesFor } from "./messages";
import en from "./messages/en";
import { HIJRI_MONTHS } from "@/lib/hijri";
import { SUMMARY_WORDS, TODO_WORDS, YEAR_WORDS } from "@/lib/my-zakat";
import { PHONE_WORDS } from "@/lib/phone-features";
import { DEED_KEYS } from "@/content/sadaqah";
import { GUIDE_ALSO, GUIDE_ASSETS } from "@/lib/guide-state";
import { DEBT_NOTE_WORDS } from "@/lib/debts";
import { ACCOUNT_KINDS, type AccountCurrency, type AccountKey } from "@/lib/accounts";

/** Every string in a message tree, by its path. */
function strings(node: unknown, path = ""): [string, string][] {
  if (typeof node === "string") return [[path, node]];
  if (Array.isArray(node)) return node.flatMap((v, i) => strings(v, `${path}[${i}]`));
  if (node && typeof node === "object") {
    return Object.entries(node).flatMap(([k, v]) => strings(v, path ? `${path}.${k}` : k));
  }
  return [];
}

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

/**
 * Blanks a language may leave out, saying "they" instead: naming the person
 * there would need the name itself to change (Urdu "آپ کے بیٹے پر", not
 * "آپ کا بیٹا پر"), and the card it is on already names them.
 */
const MAY_LEAVE_OUT: Record<string, string[]> = { "familyPage.planner.theyOwe": ["name"] };

describe("translations", () => {
  const english = new Map(strings(en));

  for (const locale of LOCALES) {
    it(`${locale} keeps every placeholder, and only those`, () => {
      const mismatched: string[] = [];
      for (const [path, text] of strings(messagesFor(locale))) {
        // Lists may differ in length between languages; compare by shape.
        const source = english.get(path) ?? english.get(path.replace(/\[\d+\]/g, "[0]"));
        if (source === undefined) continue;
        const has = placeholders(text);
        const wanted = placeholders(source).filter((p) => has.includes(p) || !MAY_LEAVE_OUT[path]?.includes(p));
        if (wanted.join() !== has.join()) mismatched.push(path);
      }
      expect(mismatched).toEqual([]);
    });

    it(`${locale} leaves nothing blank that English fills`, () => {
      const blank = strings(messagesFor(locale))
        .filter(([path, text]) => text.trim() === "" && (english.get(path) ?? "x").trim() !== "")
        .map(([path]) => path);
      expect(blank).toEqual([]);
    });
  }

  it("keeps the full FAQ in every language", () => {
    for (const locale of LOCALES) expect(messagesFor(locale).faq).toHaveLength(en.faq.length);
  });

  it("keeps the beginner page and next steps whole in every language", () => {
    for (const locale of LOCALES) {
      const m = messagesFor(locale);
      expect(m.start.counts, locale).toHaveLength(en.start.counts.length);
      expect(m.start.notCounts, locale).toHaveLength(en.start.notCounts.length);
      expect(m.start.words, locale).toHaveLength(en.start.words.length);
      expect(m.calc.nextSteps, locale).toHaveLength(en.calc.nextSteps.length);
      expect(m.sources.items, locale).toHaveLength(en.sources.items.length);
      expect(m.fitr.sections, locale).toHaveLength(en.fitr.sections.length);
      expect(m.fitr.faq, locale).toHaveLength(en.fitr.faq.length);
    }
  });

  it("keeps My zakat's lists whole in every language", () => {
    for (const locale of LOCALES) {
      const m = messagesFor(locale).my;
      expect(m.months, locale).toHaveLength(12);
      expect(m.faq, locale).toHaveLength(en.my.faq.length);
      expect(m.give.toChoices, locale).toHaveLength(en.my.give.toChoices.length);
    }
  });

  it("keeps the giving guide's lists whole in every language", () => {
    for (const locale of LOCALES) {
      const m = messagesFor(locale).give;
      // One picture for each step outwards, and the title says six questions.
      expect(m.near.steps, locale).toHaveLength(4);
      expect(m.charity.questions, locale).toHaveLength(6);
      expect(m.law.places, locale).toHaveLength(en.give.law.places.length);
      expect(m.faq, locale).toHaveLength(en.give.faq.length);
      expect(m.eight.check, locale).toContain("{link}");
    }
  });

  it("keeps the Ramadan page's links and blanks in every language", () => {
    for (const locale of LOCALES) {
      const m = messagesFor(locale).ramadanPage;
      expect(m.zakat.body, locale).toContain("{link}");
      expect(m.fitr.body, locale).toContain("{link}");
      expect(m.faq, locale).toHaveLength(en.ramadanPage.faq.length);
      const p = m.planner;
      expect(p.night, locale).toContain("{n}");
      expect(p.evening, locale).toContain("{date}");
      for (const line of [p.eventOne, p.eventLine]) {
        expect(line, locale).toContain("{n}");
        expect(line, locale).toContain("{amount}");
      }
      expect(p.eventLine, locale).toContain("{date}");
    }
  });

  it("keeps the missed fasts page's links and blanks in every language", () => {
    for (const locale of LOCALES) {
      const m = messagesFor(locale).fastsPage;
      expect(m.years.body, locale).toContain("{link}");
      expect(m.faq, locale).toHaveLength(en.fastsPage.faq.length);
      expect(Object.keys(m.reasons), locale).toEqual(Object.keys(en.fastsPage.reasons));
      const h = m.helper;
      expect(h.useFitr, locale).toContain("{amount}");
      expect(h.eventAlarm, locale).toContain("{title}");
      expect(h.fidyaTotal.other, locale).toContain("{amount}");
      expect(h.fidyaTotal.other, locale).toContain("{count}");
      for (const line of [h.kaffarahFast, h.oathFast]) {
        expect(line, locale).toContain("{days}");
        expect(line, locale).toContain("{each}");
      }
      for (const line of [h.kaffarahFeed, h.kaffarahFeedCost, h.oathFeed, h.oathFeedCost]) {
        expect(line, locale).toContain("{people}");
      }
      for (const line of [h.kaffarahFeedCost, h.oathFeedCost]) expect(line, locale).toContain("{amount}");
      for (const line of [h.oathFeed, h.oathFeedCost]) expect(line, locale).toContain("{each}");
      // Bold marks come in pairs, so nothing is left half bold.
      for (const line of [h.kaffarahFast, h.oathFeed, h.oathFeedCost]) {
        expect(line.split("**").length % 2, locale).toBe(1);
      }
    }
  });

  it("gives every deed of sadaqah its words and source in every language", () => {
    expect(Object.keys(en.sadaqahPage.deeds)).toEqual([...DEED_KEYS]);
    for (const locale of LOCALES) {
      const m = messagesFor(locale).sadaqahPage;
      expect(m.zakat.body, locale).toContain("{link}");
      expect(m.faq, locale).toHaveLength(en.sadaqahPage.faq.length);
      for (const key of DEED_KEYS) {
        const deed = m.deeds[key];
        for (const part of [deed.title, deed.text, deed.ref]) expect(part.trim(), `${locale} ${key}`).not.toBe("");
        // A grade is English only, and shown only once a scholar has checked it.
        if (locale !== "en") expect(deed.ref, `${locale} ${key}`).not.toMatch(/graded/);
      }
    }
  });

  it("names each of the guide's extra choices, and where each leads, in every language", () => {
    expect(Object.keys(en.guide.have.also)).toEqual([...GUIDE_ALSO]);
    expect(Object.keys(en.guide.result.also)).toEqual([...GUIDE_ALSO]);
    for (const locale of LOCALES) {
      const m = messagesFor(locale);
      // Every tile on the first question is told apart by its words alone.
      const tiles = [
        ...GUIDE_ASSETS.map((k) => (k === "more" ? m.guide.have.more : m.calc.fields[k].label)),
        ...Object.values(m.guide.have.also),
      ];
      expect(new Set(tiles).size, locale).toBe(tiles.length);
    }
  });

  it("keeps the shop page's link, blanks and questions in every language", () => {
    for (const locale of LOCALES) {
      const m = messagesFor(locale).shopPage;
      expect(m.more.body, locale).toContain("{link}");
      expect(m.planner.due, locale).toContain("{amount}");
      expect(m.faq, locale).toHaveLength(en.shopPage.faq.length);
    }
  });

  it("keeps the family page's link, blanks, names and questions in every language", () => {
    for (const locale of LOCALES) {
      const m = messagesFor(locale).familyPage;
      const p = m.planner;
      expect(m.paying.body, locale).toContain("{link}");
      expect(m.faq, locale).toHaveLength(en.familyPage.faq.length);
      for (const key of ["gives", "allYouOwn", "lessDebts"] as const) expect(p[key], `${locale} ${key}`).toContain("{amount}");
      for (const key of ["pooledOne", "pooledMany"] as const) {
        expect(p[key], `${locale} ${key}`).toContain("{amount}");
        expect(p[key], `${locale} ${key}`).toContain("{names}");
      }
      expect(p.remove, locale).toContain("{name}");
      expect(p.silver, locale).toContain("{weight}");
      expect(p.gold, locale).toContain("{weight}");
      expect(p.weightGrams, locale).toContain("{grams}");
      expect(p.weightTola, locale).toMatch(/\{tola\}.*\{grams\}|\{grams\}.*\{tola\}/);
      // Each card, and each button that adds one, is told apart by its words alone.
      expect(new Set(Object.values(p.relations)).size, locale).toBe(Object.keys(en.familyPage.planner.relations).length);
      expect(Object.keys(p.say), locale).toEqual(Object.keys(en.familyPage.planner.say));
    }
  });

  it("keeps the quiz's links and blanks in every language, with Yes and No told apart", () => {
    for (const locale of LOCALES) {
      const m = messagesFor(locale).quizPage;
      const g = m.game;
      expect(m.source.body, locale).toContain("{applies}");
      expect(m.source.body, locale).toContain("{who}");
      expect(m.faq, locale).toHaveLength(en.quizPage.faq.length);
      for (const key of ["missedApplies", "missedWho"] as const) expect(g[key], `${locale} ${key}`).toContain("{label}");
      expect(g.question, locale).toMatch(/\{n\}.*\{total\}|\{total\}.*\{n\}/);
      expect(g.score, locale).toMatch(/\{score\}.*\{total\}|\{total\}.*\{score\}/);
      expect(g.readWhy, locale).toContain("{verdict}");
      expect(g.yes, locale).not.toBe(g.no);
      expect(g.right, locale).not.toBe(g.notQuite);
    }
  });

  it("keeps the farm page's links, blanks and bold mark in every language, and counts its animals", () => {
    for (const locale of LOCALES) {
      const m = messagesFor(locale).farmPage;
      const p = m.planner;
      expect(m.notCovered.body, locale).toContain("{link}");
      expect(m.faq, locale).toHaveLength(en.farmPage.faq.length);
      expect(p.fedNote, locale).toContain("{link}");
      expect(p.fedNote.split("**").length, locale).toBe(3);
      expect(p.give, locale).toContain("{what}");
      expect(p.weightMaund, locale).toMatch(/\{maund\}.*\{kg\}/);
      for (const key of ["rain", "irrigated", "both"] as const) expect(p.waterings[key].share, `${locale} ${key}`).not.toBe("");
      // Each animal given reads with its number, whichever plural form the language picks.
      for (const [key, given] of Object.entries(p.given)) {
        for (const n of [3, 25, 140]) expect(counted(given.count, n, LOCALE_INFO[locale].intl), `${locale} ${key} ${n}`).toContain(String(n));
      }
    }
  });

  it("keeps the bank interest page's links, blanks and bold marks in every language", () => {
    for (const locale of LOCALES) {
      const m = messagesFor(locale).interestPage;
      expect(m.charges.body, locale).toContain("{link}");
      expect(m.faq, locale).toHaveLength(en.interestPage.faq.length);
      const h = m.helper;
      expect(h.giveAway, locale).toContain("{amount}");
      expect(h.given, locale).toContain("{amount}");
      expect(h.count, locale).toContain("{yours}");
      expect(h.count, locale).toContain("{total}");
      for (const line of [h.done, h.remind]) expect(line, locale).toContain("{link}");
      for (const line of [m.charges.body, h.giveAway, h.notZakat, h.count]) {
        expect(line.split("**").length, locale).toBe(3);
      }
    }
  });

  it("names the other person in the debts page's lines only where there is a name", () => {
    for (const locale of LOCALES) {
      const h = messagesFor(locale).debtsPage.helper;
      for (const line of [h.sendToo, h.sendTo, h.reminder.theyPay, h.reminder.youPay, h.note.lent, h.note.borrowed]) {
        expect(line.named, locale).toContain("{who}");
        expect(line.nobody, locale).not.toContain("{who}");
      }
    }
    expect(en.debtsPage.helper.note).toEqual(DEBT_NOTE_WORDS);
  });

  it("words every registered account in every language, keeping its own name", () => {
    const words = en.calc.accounts;
    expect(Object.keys(words.kinds).sort()).toEqual(ACCOUNT_KINDS.map((k) => k.key).sort());
    for (const kind of ACCOUNT_KINDS) expect(words.kinds[kind.key].label, kind.key).toBe(kind.label);
    expect(Object.keys(words.methods).sort()).toEqual([...new Set(ACCOUNT_KINDS.flatMap((k) => k.methods))].sort());
    // The names people know their account by stay as they are.
    const names: Record<AccountKey, string[]> = {
      rrsp: ["RRSP", "RRIF"],
      tfsa: ["TFSA"],
      resp: ["RESP"],
      k401: ["401(k)", "403(b)"],
      ira: ["IRA"],
      roth: ["Roth IRA"],
      workplace: [],
      sipp: ["SIPP"],
    };
    const currencies: AccountCurrency[] = ["CAD", "USD", "GBP"];
    for (const locale of LOCALES) {
      const own = messagesFor(locale).calc.accounts;
      for (const kind of ACCOUNT_KINDS) {
        for (const name of names[kind.key]) expect(own.kinds[kind.key].label, `${locale} ${kind.key}`).toContain(name);
      }
      for (const currency of currencies) {
        expect(own.views[currency], `${locale} ${currency}`).toHaveLength(words.views[currency].length);
        expect(own.sources[currency], `${locale} ${currency}`).toHaveLength(words.sources[currency].length);
      }
    }
  });

  it("keeps the gifts and independence pages' lists and links in every language", () => {
    for (const locale of LOCALES) {
      const all = messagesFor(locale);
      expect(all.donatePage.pays, locale).toHaveLength(en.donatePage.pays.length);
      for (const line of [all.donatePage.notZakat, all.donatePage.noMoney, all.independencePage.data.text, all.independencePage.method]) {
        expect(line, locale).toContain("{link}");
      }
      expect(all.independencePage.runBy.named, locale).toContain("{name}");
    }
  });

  it("gives My zakat's code the same English words it falls back to", () => {
    expect(en.my.months).toEqual(HIJRI_MONTHS);
    expect(en.my.todo).toEqual(TODO_WORDS);
    expect(en.my.summary).toEqual(SUMMARY_WORDS);
    expect(en.my.islamicYear).toEqual(YEAR_WORDS);
    expect(en.my.lines).toEqual(PHONE_WORDS);
  });
});

describe("counts", () => {
  it("take each language's plural form", () => {
    const ar = messagesFor("ar").my.lines.fasts.left;
    const intl = "ar-u-nu-latn";
    expect(counted(ar, 1, intl)).toBe("يوم واحد للقضاء");
    expect(counted(ar, 2, intl)).toBe("يومان للقضاء");
    expect(counted(ar, 5, intl)).toBe("5 أيام للقضاء");
    expect(counted(ar, 11, intl)).toBe("11 يومًا للقضاء");
    expect(counted(ar, 100, intl)).toBe("100 يوم للقضاء");
    // Indonesian has one form, with the number in it.
    expect(counted(messagesFor("id").my.lines.fasts.left, 1, "id-ID")).toBe("1 puasa harus diganti");
    expect(counted(en.my.lines.fasts.left, 1200, "en-CA")).toBe("1,200 fasts to make up");
  });
});

describe("locale paths", () => {
  it("prefixes every language but English", () => {
    expect(localePath("en", "/calculator")).toBe("/calculator");
    expect(localePath("ar", "/calculator")).toBe("/ar/calculator");
    expect(localePath("fr", "/")).toBe("/fr");
  });

  it("splits a path back into language and page", () => {
    expect(splitLocale("/ur/calculator")).toEqual({ locale: "ur", path: "/calculator" });
    expect(splitLocale("/id")).toEqual({ locale: "id", path: "/" });
    expect(splitLocale("/dashboard")).toEqual({ locale: "en", path: "/dashboard" });
    expect(splitLocale("/en/calculator")).toEqual({ locale: "en", path: "/en/calculator" });
  });

  it("knows which pages exist in every language", () => {
    for (const path of ["/", "/guide", "/calculator", "/nisab", "/nisab/pkr", "/phone", "/my", "/give", "/ramadan", "/fasts", "/sadaqah", "/interest", "/shop", "/family", "/quiz", "/farm", "/debts", "/independence", "/donate"]) {
      expect(isLocalizedPath(path), path).toBe(true);
    }
    for (const path of ["/privacy", "/guides", "/nisab/PKR", "/nisab/pkr/x", "/start"]) {
      expect(isLocalizedPath(path), path).toBe(false);
    }
  });

  it("lists every language for hreflang, with English as the default", () => {
    const alt = languageAlternates("/calculator");
    expect(alt["x-default"]).toBe("/calculator");
    expect(alt.tr).toBe("/tr/calculator");
    expect(Object.keys(alt)).toHaveLength(LOCALES.length + 1);
  });

  it("fills placeholders and leaves unknown ones alone", () => {
    expect(fmt("{a} of {b}", { a: 1, b: "two" })).toBe("1 of two");
    expect(fmt("{a} {missing}", { a: "x" })).toBe("x {missing}");
    // An amount that ends in a full stop ends the sentence with it.
    expect(fmt("نحو {amount}.", { amount: "\u200f27,500 ر.س.\u200f" })).toBe("نحو \u200f27,500 ر.س.\u200f");
    expect(fmt("about {amount}.", { amount: "$27,500" })).toBe("about $27,500.");
    expect(fmt("{a}. {b}.", { a: "x.", b: "y" })).toBe("x. y.");
  });
});
