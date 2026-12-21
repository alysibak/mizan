/**
 * "What do you have?": one list, asked the same way in the guide, account
 * setup and What I own, with the same pictures, names and order. The guide's
 * tiles came first (they were built and tried with first-timers); the other
 * two places take them from here.
 *
 * Each kind says what it becomes in each place: the calculator's fields the
 * guide asks about, and the account's categories (`categories.ts`) a holding
 * of that kind is added as. A kind the account cannot hold as a line (crops
 * are counted at harvest and animals by head, and the rest are not holdings
 * at all) has its own page instead, which the account links to.
 */

import {
  IconBank,
  IconCash,
  IconChart,
  IconCoins,
  IconGoldBar,
  IconNecklace,
  IconOpenHand,
  IconShop,
  IconUsers,
  IconWheat,
  IconYear,
} from "@/components/icons";
import type { Messages } from "@/i18n/messages/en";
import type { CategoryKey } from "./categories";
import type { CalcFieldKey } from "./calculator";
import { GUIDE_ALSO, GUIDE_ASSETS, type GuideAlso, type GuideAsset } from "./guide-state";

/** A tile on "What do you have?". The guide keeps them as its steps and "also" picks. */
export type HaveKind = GuideAsset | GuideAlso;

/** The words the names come from: the guide's, which every language has. */
export type HaveWords = { guide: Pick<Messages["guide"], "have">; calc: Pick<Messages["calc"], "fields"> };

/** Each kind's name, in the page's language, for components that are handed them. */
export type HaveNames = Record<HaveKind, string>;

export interface HaveKindMeta {
  value: HaveKind;
  Icon: (p: { className?: string }) => React.ReactNode;
  /** Its name on the tile, from the guide's words. */
  name: (w: HaveWords) => string;
  /**
   * The account's categories a holding of this kind is added as, the usual
   * one first. Empty where the account keeps no such line.
   */
  categories: readonly CategoryKey[];
  /** The guide's and calculator's fields it asks about. */
  fields: readonly CalcFieldKey[];
  /** The page that works it out, for kinds counted on their own. */
  href: string | null;
}

/** The rarer kinds of wealth, asked about together in the guide's one step. */
const MORE_FIELDS: readonly CalcFieldKey[] = [
  "receivables",
  "trading",
  "longterm",
  "crypto",
  "business",
  "pension",
  "other",
];

export const HAVE_KINDS: readonly HaveKindMeta[] = [
  { value: "cash", Icon: IconCash, name: (w) => w.calc.fields.cash.label, categories: ["cash"], fields: ["cash"], href: null },
  { value: "bank", Icon: IconBank, name: (w) => w.calc.fields.bank.label, categories: ["bank"], fields: ["bank"], href: null },
  { value: "gold", Icon: IconGoldBar, name: (w) => w.calc.fields.gold.label, categories: ["gold"], fields: ["gold"], href: null },
  {
    value: "jewellery",
    Icon: IconNecklace,
    name: (w) => w.calc.fields.jewellery.label,
    categories: ["jewellery"],
    fields: ["jewellery"],
    href: null,
  },
  { value: "silver", Icon: IconCoins, name: (w) => w.calc.fields.silver.label, categories: ["silver"], fields: ["silver"], href: null },
  {
    value: "more",
    Icon: IconChart,
    name: (w) => w.guide.have.more,
    // The same rarer kinds as the guide's step, in its order; the account
    // offers them in a list once this tile is tapped.
    categories: ["receivables", "stocks_trading", "stocks_longterm", "crypto", "business_inventory", "pension", "other"],
    fields: MORE_FIELDS,
    href: null,
  },
  // A shop's goods are a holding the account keeps (its till and bank are
  // cash and bank); the shop page works out all of it together.
  {
    value: "shop",
    Icon: IconShop,
    name: (w) => w.guide.have.also.shop,
    categories: ["business_inventory"],
    fields: ["business"],
    href: "/shop",
  },
  // Counted on their own pages, not as holdings.
  { value: "farm", Icon: IconWheat, name: (w) => w.guide.have.also.farm, categories: [], fields: [], href: "/farm" },
  { value: "family", Icon: IconUsers, name: (w) => w.guide.have.also.family, categories: [], fields: [], href: "/family" },
  { value: "interest", Icon: IconOpenHand, name: (w) => w.guide.have.also.interest, categories: [], fields: [], href: "/interest" },
  { value: "missed", Icon: IconYear, name: (w) => w.guide.have.also.missed, categories: [], fields: [], href: "/missed-years" },
];

const BY_VALUE = new Map(HAVE_KINDS.map((k) => [k.value, k]));

export function haveKind(value: HaveKind): HaveKindMeta {
  return BY_VALUE.get(value)!;
}

export function isHaveKind(value: unknown): value is HaveKind {
  return typeof value === "string" && BY_VALUE.has(value as HaveKind);
}

/** Every tile's name, for a page to hand to the components that show them. */
export function haveNames(w: HaveWords): HaveNames {
  return Object.fromEntries(HAVE_KINDS.map((k) => [k.value, k.name(w)])) as HaveNames;
}

/**
 * What the account's pages are handed: each tile's name, and the line the
 * guide's answer links each page with ("Your harvest and animals, counted on
 * their own").
 */
export type HaveText = { names: HaveNames; pages: Record<GuideAlso, string> };

export function haveText(m: {
  guide: Pick<Messages["guide"], "have" | "result">;
  calc: Pick<Messages["calc"], "fields">;
}): HaveText {
  return { names: haveNames(m), pages: { ...m.guide.result.also } };
}

/** The tile an account category is found under: its own, or "more" for the rarer ones. */
export function kindForCategory(category: string): HaveKind {
  return HAVE_KINDS.find((k) => (k.categories as readonly string[]).includes(category))?.value ?? "more";
}

/** The kinds the guide asks about one step each, and the ones other pages answer. */
export const isGuideAsset = (v: HaveKind): v is GuideAsset => (GUIDE_ASSETS as readonly string[]).includes(v);
export const isGuideAlso = (v: HaveKind): v is GuideAlso => (GUIDE_ALSO as readonly string[]).includes(v);
