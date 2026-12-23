import { createElement } from "react";
import {
  IconBank,
  IconBox,
  IconCash,
  IconChart,
  IconCoins,
  IconCrypto,
  IconGoldBar,
  IconJar,
  IconNecklace,
  IconOwed,
  IconReceipt,
  IconShop,
} from "@/components/icons";

export type HoldingKind = "cash" | "metals" | "investments" | "owed" | "business" | "other";

type Pictogram = (p: { className?: string }) => React.ReactNode;

/**
 * Each kind of holding, in the order people think of their money. Home's
 * summary and What I own group by these, so the two always agree.
 */
export const KINDS: { kind: HoldingKind; categories: string[]; Icon: Pictogram }[] = [
  { kind: "cash", categories: ["cash", "bank"], Icon: IconCash },
  { kind: "metals", categories: ["gold", "silver", "jewellery"], Icon: IconGoldBar },
  { kind: "investments", categories: ["stocks_trading", "stocks_longterm", "crypto", "pension"], Icon: IconChart },
  { kind: "owed", categories: ["receivables"], Icon: IconOwed },
  { kind: "business", categories: ["business_inventory"], Icon: IconShop },
  { kind: "other", categories: ["other"], Icon: IconBox },
];

const KNOWN = new Set(KINDS.flatMap((k) => k.categories));

/** The kind a category is summed under; anything unknown is "other". */
export function kindOf(category: string): HoldingKind {
  if (!KNOWN.has(category)) return "other";
  return KINDS.find((k) => k.categories.includes(category))!.kind;
}

/** One holding's own pictogram, a little more particular than its kind's. */
const CATEGORY_ICON: Record<string, Pictogram> = {
  cash: IconCash,
  bank: IconBank,
  gold: IconGoldBar,
  silver: IconCoins,
  jewellery: IconNecklace,
  stocks_trading: IconChart,
  stocks_longterm: IconChart,
  crypto: IconCrypto,
  pension: IconJar,
  receivables: IconOwed,
  business_inventory: IconShop,
  other: IconBox,
};

/** A debt's pictogram. */
export const DebtIcon = IconReceipt;

/** The pictogram for a line of What I own: a holding by its category, or a debt (no category). */
export function LineIcon({ category, className }: { category: string | null; className?: string }) {
  return createElement(category === null ? DebtIcon : (CATEGORY_ICON[category] ?? IconBox), { className });
}

/**
 * Holdings sorted into their kinds, in the kinds' order, keeping each kind's
 * own order inside; kinds with nothing in them are left out.
 */
export function byKind<T extends { category: string }>(items: T[]): { kind: HoldingKind; Icon: Pictogram; items: T[] }[] {
  return KINDS.map(({ kind, Icon }) => ({ kind, Icon, items: items.filter((i) => kindOf(i.category) === kind) })).filter(
    (g) => g.items.length > 0,
  );
}
