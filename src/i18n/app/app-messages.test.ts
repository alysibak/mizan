import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CATEGORY_LIST } from "@/lib/categories";
import { paymentWindow } from "@/lib/giving-window";
import { MADHHABS, MADHHAB_LABELS, categoryForMadhhab } from "@/lib/madhhab";
import { LOCALES } from "../config";
import en from "./en";
import { appFormats, categoryWords, windowDetail } from "./formats";
import { appMessagesFor } from "./index";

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

/** A form of a counted line: Arabic's "two" needs no {count}, English's "other" does. */
const PLURAL_FORM = /\.(zero|one|two|few|many|other)$/;

describe("the account's words", () => {
  const english = new Map(strings(en));

  for (const locale of LOCALES) {
    it(`${locale} keeps every placeholder, and only those`, () => {
      const mismatched: string[] = [];
      for (const [path, text] of strings(appMessagesFor(locale))) {
        const found = placeholders(text);
        if (PLURAL_FORM.test(path)) {
          if (found.some((p) => p !== "count")) mismatched.push(path);
          continue;
        }
        const source = english.get(path);
        if (source === undefined) {
          mismatched.push(`${path} (not in English)`);
          continue;
        }
        if (placeholders(source).join() !== found.join()) mismatched.push(path);
      }
      expect(mismatched).toEqual([]);
    });

    it(`${locale} leaves nothing blank and keeps every list whole`, () => {
      const m = appMessagesFor(locale);
      expect(strings(m).filter(([, text]) => text.trim() === "").map(([path]) => path)).toEqual([]);
      expect(m.hijriMonths).toHaveLength(12);
      expect(m.begin.steps).toHaveLength(en.begin.steps.length);
      expect(Object.keys(m.errors).sort()).toEqual(Object.keys(en.errors).sort());
      expect(m.begin.given.other).toContain("{count}");
    });
  }

  it("translates only what the server really says", () => {
    // The keys of `errors` are the server's exact English words: a key that no
    // longer appears in the code would never be translated.
    const root = join(__dirname, "../..");
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) {
          if (!path.endsWith(join("i18n", "app"))) walk(path);
        } else if (/\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name)) files.push(path);
      }
    };
    walk(root);
    const code = files.map((f) => readFileSync(f, "utf8")).join("\n");
    const missing = Object.keys(en.errors).filter((key) => !code.includes(key));
    expect(missing).toEqual([]);
  });
});

describe("the kinds of holding", () => {
  it("are named and explained in English as the app's own lists say", () => {
    for (const { key } of CATEGORY_LIST) {
      for (const madhhab of MADHHABS) {
        const meta = categoryForMadhhab(key, madhhab);
        expect(categoryWords(en, key, madhhab)).toEqual({ label: meta.label, note: meta.note });
      }
    }
  });

  it("fall back to Something else for a kind the account does not know", () => {
    for (const locale of LOCALES) {
      const t = appMessagesFor(locale);
      expect(categoryWords(t, "not-a-kind").label).toBe(t.assets.categories.other);
    }
  });
});

describe("the madhhabs", () => {
  it("are named in English as the statement names them", () => {
    expect(en.settings.counted.madhhabs).toEqual(MADHHAB_LABELS);
  });
});

describe("which zakat counts toward the year", () => {
  const today = new Date("2026-06-01T12:00:00Z");
  const windows = [
    paymentWindow("2026-01-10", today),
    // Part of the year already counted toward the copy kept before it.
    paymentWindow("2026-01-10", today, "2026-02-01"),
    paymentWindow(null, today),
  ];

  it("is said in English as giving-window.ts says it", () => {
    expect(windows.map((w) => w.kind)).toEqual(["hawl", "hawl", "gregorian"]);
    expect(windows[1].start).not.toBe(windows[1].cycleStart);
    for (const w of windows) expect(windowDetail(en, w, appFormats("en").dates)).toBe(w.detail);
  });

  it("names the days in every language", () => {
    for (const locale of LOCALES) {
      const t = appMessagesFor(locale);
      const { dates } = appFormats(locale);
      const carried = windowDetail(t, windows[1], dates);
      expect(carried).not.toMatch(/\{\w+\}/);
      expect(carried).toContain(new Date("2026-02-01T12:00:00Z").toLocaleDateString(dates, {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }));
    }
  });
});
