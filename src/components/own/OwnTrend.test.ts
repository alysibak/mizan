import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import OwnTrend, { type TrendMove } from "./OwnTrend";
import { plainMoney } from "@/components/plain-money";
import { appMessagesFor } from "@/i18n/app";

const t = appMessagesFor("en").assets.trend;
const labels = { ...t, title: "This zakat year" };
const steps = [
  { day: "2026-01-18", value: 29_840 },
  { day: "2026-06-01", value: 31_260 },
  { day: "2026-12-22", value: 36_520.52 },
];
const move = (label: string, by: number, kind: TrendMove["kind"] = "changed"): TrendMove => ({ label, by, kind });
const signed = (n: number) => plainMoney(n, "CAD", "en-CA", { signed: true });

/** The list's rows as text, newest first, each with the lines under it. */
function render(moves: TrendMove[][]) {
  const html = renderToStaticMarkup(
    createElement(OwnTrend, { steps, moves, today: "2026-12-24", currency: "CAD", intl: "en-CA", dates: "en-GB", labels }),
  );
  const text = (s: string) =>
    s
      .replace(/<[^>]+>/g, "")
      .replace(/&amp;/g, "&")
      .replace(/&#x27;/g, "'")
      .replace(/&quot;/g, '"')
      .trim();
  const list = html.slice(html.indexOf("<ol"));
  const rows = list.split(/<li class="flex flex-wrap items-baseline justify-between gap-x-4 border-b/).slice(1);
  return {
    html,
    rows: rows.map((row) => ({
      lines: [...row.matchAll(/<li class="flex flex-wrap items-baseline justify-between gap-x-3[^"]*">([\s\S]*?)<\/li>/g)].map((m) =>
        text(m[1]),
      ),
    })),
  };
}

describe("the year's list", () => {
  it("lists what moved each change under it, with how, and nothing under the year's first day", () => {
    const { rows } = render([
      [],
      [move("Chequing", 1420)],
      [move("Chequing", 900), move("Gold coins", 95.02, "price"), move("Loan to Ali", 800, "added"), move("Car", -2000, "removed")],
    ]);
    expect(rows.map((r) => r.lines)).toEqual([
      [
        `Chequing${signed(900)}`,
        `Gold coins · new price${signed(95.02)}`,
        `Loan to Ali · added${signed(800)}`,
        `Car · removed${signed(-2000)}`,
      ],
      [`Chequing${signed(1420)}`],
      [],
    ]);
  });

  it("shows six lines whole, and folds a seventh and more into one line with what they came to", () => {
    const six = [1, 2, 3, 4, 5, 6].map((n) => move(`Line ${n}`, 100 * n));
    const nine = [...six, move("Line 7", 70), move("Line 8", -30), move("Line 9", 5)];
    const { rows } = render([[], six, nine]);
    expect(rows[1].lines).toHaveLength(6);
    expect(rows[0].lines).toEqual([
      ...nine.slice(0, 5).map((m) => `${m.label}${signed(m.by)}`),
      `4 more${signed(600 + 70 - 30 + 5)}`,
    ]);
  });

  it("names the line's ends with the day and what the whole came to", () => {
    const { html } = render([[], [], []]);
    const ends = html.slice(html.indexOf('class="mt-2 flex flex-wrap justify-between gap-x-4"'), html.indexOf("<details"));
    // The amount's sign and cents are spans of their own: no spaces between tags.
    const text = ends.replace(/<[^>]+>/g, "");
    expect(text).toContain("18 Jan 2026");
    expect(text).toContain(plainMoney(29_840, "CAD", "en-CA"));
    expect(text).toContain("Today");
    expect(text).toContain(plainMoney(36_520.52, "CAD", "en-CA"));
  });
});
