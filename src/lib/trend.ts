/** A holding at a day's end, as kept with that day's figures. */
export interface Holding {
  id: string;
  category: string;
  label: string;
  amount: number;
  /**
   * What the person entered, when it is not the amount itself: a weight
   * ("g:12.5:0.999:gold") or a figure in another currency ("fx:USD:1000").
   * Unchanged while the amount moves, it was the price or the rate that moved it.
   */
  basis?: string;
}

/** A day's whole, as kept: the person's own calendar day, YYYY-MM-DD. */
export interface DayTotal {
  day: string;
  currency: string;
  own: number;
  /** Each holding at the day's end, when kept. */
  holdings?: readonly Holding[] | null;
}

/** The whole from a day on, until the next change. */
export interface TrendStep {
  day: string;
  value: number;
  /** The holdings behind the value, when kept. */
  holdings?: readonly Holding[] | null;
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
  const behind = (r: DayTotal) => (r.holdings ? { holdings: r.holdings } : {});
  if (before) steps.push({ day: start, value: before.own, ...behind(before) });
  for (const r of kept) {
    if (r.day < start) continue;
    const last = steps.at(-1);
    if (last && last.day === r.day) {
      // The first day itself was kept (a day has one row): it says more than the day carried in.
      last.value = r.own;
      last.holdings = r.holdings ?? undefined;
      continue;
    }
    if (last && sameMoney(last.value, r.own)) {
      // The whole came to the same: holdings that moved about show in the next
      // step's list. A step kept without its holdings takes these, the same whole's.
      if (!last.holdings && r.holdings) last.holdings = r.holdings;
      continue;
    }
    steps.push({ day: r.day, value: r.own, ...behind(r) });
  }
  return steps;
}

/** A holding as kept with a day: its figure, and what it was entered as. */
export function holdingOf(a: {
  id: string;
  category: string;
  label: string;
  amount: number;
  grams?: number | null;
  purity?: number | null;
  metal?: string | null;
  foreignCurrency?: string | null;
  foreignAmount?: number | null;
}): Holding {
  const basis =
    a.grams != null
      ? `g:${a.grams}:${a.purity ?? ""}:${a.metal ?? a.category}`
      : a.foreignCurrency && a.foreignAmount != null
        ? `fx:${a.foreignCurrency}:${a.foreignAmount}`
        : null;
  return { id: a.id, category: a.category, label: a.label, amount: a.amount, ...(basis ? { basis } : {}) };
}

/** A day's holdings from what was kept, or nothing when there are none or they do not read. */
export function parseHoldings(text: string | null | undefined): Holding[] | null {
  if (!text) return null;
  try {
    const list: unknown = JSON.parse(text);
    if (!Array.isArray(list)) return null;
    const ok = list.every(
      (h) =>
        h !== null &&
        typeof h === "object" &&
        typeof h.id === "string" &&
        typeof h.category === "string" &&
        typeof h.label === "string" &&
        typeof h.amount === "number" &&
        Number.isFinite(h.amount) &&
        (h.basis === undefined || typeof h.basis === "string"),
    );
    return ok ? (list as Holding[]) : null;
  } catch {
    return null;
  }
}

/**
 * How a holding moved the whole: added, removed, changed by the person, or
 * moved by a new metal price or exchange rate with what they entered unchanged.
 */
export type MoveKind = "added" | "removed" | "changed" | "price" | "rate";

export interface HoldingMove {
  id: string;
  label: string;
  category: string;
  /** What it added to the whole, or took from it. */
  by: number;
  kind: MoveKind;
}

const cents = (n: number) => Math.round(n * 100) / 100;

/**
 * What each holding did between two days, largest first: the reasons the
 * whole moved, adding up to the move. A holding that came to the same drops
 * out. Holdings are the same by id, or else by kind and name: a restored
 * backup gives each one a new id.
 */
export function holdingMoves(before: readonly Holding[], after: readonly Holding[]): HoldingMove[] {
  const was = new Map(before.map((h) => [h.id, h]));
  const name = (h: Holding) => `${h.category}\u0000${h.label}`;
  const ids = new Set(after.map((h) => h.id));
  const unmatched = new Map<string, Holding[]>();
  for (const h of before) {
    if (!ids.has(h.id)) unmatched.set(name(h), [...(unmatched.get(name(h)) ?? []), h]);
  }
  const moves: HoldingMove[] = [];
  for (const h of after) {
    const old = was.get(h.id) ?? unmatched.get(name(h))?.shift();
    if (old) was.delete(old.id);
    const by = cents(h.amount - (old?.amount ?? 0));
    if (sameMoney(by, 0)) continue;
    const kind: MoveKind = !old
      ? "added"
      : old.basis && old.basis === h.basis
        ? old.basis.startsWith("g:")
          ? "price"
          : "rate"
        : "changed";
    moves.push({ id: h.id, label: h.label, category: h.category, by, kind });
  }
  for (const h of was.values()) {
    if (!sameMoney(h.amount, 0)) moves.push({ id: h.id, label: h.label, category: h.category, by: cents(-h.amount), kind: "removed" });
  }
  // Stable, so equal moves keep the later day's order.
  return moves.sort((a, b) => Math.abs(b.by) - Math.abs(a.by));
}

export interface TrendShape {
  /** The line, step by step, out to `through`. */
  line: string;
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
 * `end`, the line stopping at `through` (today). Up and down, the box fits the
 * year's figures, a little in from each edge, so the changes can be seen; but
 * it always spans at least a quarter of the largest whole, so a small change
 * still looks small. Each value holds until the next change: steps, never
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
  const values = steps.map((s) => Math.max(0, s.value));
  const least = Math.min(...values);
  const most = Math.max(...values);
  const band = Math.max(most - least, most * 0.25, 1);
  let low = (least + most) / 2 - band * 0.62;
  let high = (least + most) / 2 + band * 0.62;
  if (low < 0) {
    high -= low;
    low = 0;
  }
  const x = (day: string) => r1(width * Math.min(1, Math.max(0, (dayNumber(day) - dayNumber(start)) / span)));
  const y = (value: number) => r1(height * (1 - (Math.max(0, value) - low) / (high - low)));
  const points = steps.map((s) => ({ x: x(s.day), y: y(s.value) }));
  if (points.length === 0) return { line: "", points, last: null, x };
  const last = { x: Math.max(x(through), points.at(-1)!.x), y: points.at(-1)!.y };
  let line = `M${points[0].x} ${points[0].y}`;
  for (const p of points.slice(1)) line += `H${p.x}V${p.y}`;
  line += `H${last.x}`;
  return { line, points, last, x };
}

/** A holding's figure on a day it changed. */
export interface HoldingEntry {
  day: string;
  amount: number;
  /** The change from the figure before: nothing for the first. */
  by: number | null;
  /** How it changed: nothing for the first figure kept, unless a day kept before shows it was not held. */
  kind: MoveKind | null;
}

/**
 * One holding across a stretch of days, from the days kept with holdings:
 * what it came to on the first day (carried in from the last day kept
 * before), or the day it was added, then each day it changed, ending on
 * today's figure. Known by id, or else by kind and name (a restored backup
 * gives holdings new ids), but never as another holding still held.
 */
export function holdingHistory(
  rows: readonly DayTotal[],
  live: readonly Holding[],
  id: string,
  { start, today, currency }: { start: string; today: string; currency: string },
): HoldingEntry[] {
  const now = live.find((h) => h.id === id);
  if (!now) return [];
  const others = new Set(live.filter((h) => h.id !== id).map((h) => h.id));
  const find = (list: readonly Holding[]) =>
    list.find((h) => h.id === id) ??
    list.find((h) => !others.has(h.id) && h.category === now.category && h.label === now.label) ??
    null;
  const kept = rows
    .filter((r) => r.currency === currency && r.day < today && r.holdings)
    .sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
  // Each day's figure for the holding, the stretch's first day carried in; a day kept on it says more.
  const days = new Map<string, Holding | null>();
  const before = kept.filter((r) => r.day < start).at(-1);
  if (before) days.set(start, find(before.holdings!));
  for (const r of kept) if (r.day >= start) days.set(r.day, find(r.holdings!));
  days.set(today, now);

  const entries: HoldingEntry[] = [];
  let last: Holding | null = null;
  // Whether a day kept before this one says what was held: only then is a first figure an addition.
  let known = false;
  for (const [day, held] of days) {
    if (held && !(last && sameMoney(last.amount, held.amount))) {
      const kind: MoveKind | null = !last
        ? known
          ? "added"
          : null
        : last.basis && last.basis === held.basis
          ? last.basis.startsWith("g:")
            ? "price"
            : "rate"
          : "changed";
      entries.push({ day, amount: held.amount, by: last ? cents(held.amount - last.amount) : null, kind });
    }
    last = held;
    known = true;
  }
  return entries;
}
