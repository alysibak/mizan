/** A day's whole, as kept: the person's own calendar day, YYYY-MM-DD. */
export interface DayTotal {
  day: string;
  currency: string;
  own: number;
}

/** The whole from a day on, until the next change. */
export interface TrendStep {
  day: string;
  value: number;
}

const DAY = 86_400_000;
const dayNumber = (day: string) => Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10)) / DAY;
const sameMoney = (a: number, b: number) => Math.abs(a - b) < 0.005;

/**
 * The whole across a stretch of days, as steps: what it came to on the first
 * day (carried in from the last day kept before it), then each day it changed.
 * Only days kept in the account's currency count, and a day on which the whole
 * came to the same as before adds nothing.
 */
export function trendSteps(
  rows: readonly DayTotal[],
  { start, end, currency }: { start: string; end: string; currency: string },
): TrendStep[] {
  const kept = rows
    .filter((r) => r.currency === currency && r.day <= end)
    .sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
  const steps: TrendStep[] = [];
  const before = kept.filter((r) => r.day < start).at(-1);
  if (before) steps.push({ day: start, value: before.own });
  for (const r of kept) {
    if (r.day < start) continue;
    const last = steps.at(-1);
    if (last && last.day === r.day) {
      // The first day itself was kept (a day has one row): it says more than the day carried in.
      last.value = r.own;
      continue;
    }
    if (last && sameMoney(last.value, r.own)) continue;
    steps.push({ day: r.day, value: r.own });
  }
  return steps;
}

export interface TrendShape {
  /** The line, step by step, out to `through`. */
  line: string;
  /** The same, closed down to nothing: the wash under the line. */
  area: string;
  /** Where each step begins. */
  points: { x: number; y: number }[];
  /** Where the line ends: `through`, at the last value. */
  last: { x: number; y: number } | null;
  /** Where a day falls along the box. */
  x: (day: string) => number;
}

const r1 = (n: number) => Math.round(n * 10) / 10;

/**
 * The steps drawn in a box `width` by `height`, days running from `start` to
 * `end`, the line stopping at `through` (today). The bottom of the box is
 * nothing, so a change looks as large as it is, and the highest value sits a
 * little below the top. Each value holds until the next change: steps, never
 * slopes, as the figures were.
 */
export function trendShape(
  steps: readonly TrendStep[],
  {
    start,
    end,
    through = end,
    width = 1000,
    height = 100,
  }: { start: string; end: string; through?: string; width?: number; height?: number },
): TrendShape {
  const span = Math.max(1, dayNumber(end) - dayNumber(start));
  const top = Math.max(...steps.map((s) => s.value), 0) * 1.15 || 1;
  const x = (day: string) => r1(width * Math.min(1, Math.max(0, (dayNumber(day) - dayNumber(start)) / span)));
  const y = (value: number) => r1(height * (1 - Math.max(0, value) / top));
  const points = steps.map((s) => ({ x: x(s.day), y: y(s.value) }));
  if (points.length === 0) return { line: "", area: "", points, last: null, x };
  const last = { x: Math.max(x(through), points.at(-1)!.x), y: points.at(-1)!.y };
  let line = `M${points[0].x} ${points[0].y}`;
  for (const p of points.slice(1)) line += `H${p.x}V${p.y}`;
  line += `H${last.x}`;
  return { line, area: `${line}V${height}H${points[0].x}Z`, points, last, x };
}
