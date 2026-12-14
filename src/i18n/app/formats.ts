import { Fragment, createElement, type ReactNode } from "react";
import { LOCALE_INFO, type Locale } from "@/i18n/config";
import type { CategoryKey } from "@/lib/categories";
import type { Madhhab } from "@/lib/madhhab";
import type { AppMessages, Plural } from "./en";

/**
 * The Intl tags for the account's numbers and dates. English keeps the day
 * before the month ("1 Mar 2026"), as the account always has.
 */
export function appFormats(locale: Locale): { intl: string; dates: string } {
  const { intl } = LOCALE_INFO[locale];
  return { intl, dates: locale === "en" ? "en-GB" : intl };
}

/** The words formatHijri needs for an Islamic date in the account's language. */
export function hijriWords(t: AppMessages): { months: readonly string[]; template: string } {
  return { months: t.hijriMonths, template: t.common.hijriDate };
}

/** One of the forms of a counted line ("1 payment", "3 payments"), as the language counts. */
export function plural(forms: Plural, count: number, intl: string): string {
  const rule = new Intl.PluralRules(intl).select(count);
  return (forms[rule] ?? forms.other).replace("{count}", new Intl.NumberFormat(intl).format(count));
}

/**
 * A kind of holding, named and explained in the account's language. Worn
 * jewellery is explained by the madhhab chosen in Settings. The English words
 * are the ones in categories.ts and madhhab.ts (a test keeps them the same).
 */
export function categoryWords(
  t: AppMessages,
  key: string,
  madhhab: Madhhab = "general",
): { label: string; note: string } {
  const k = (Object.hasOwn(t.assets.categories, key) ? key : "other") as CategoryKey;
  return {
    label: t.assets.categories[k],
    note: k === "jewellery" ? t.assets.jewellery[madhhab] : t.assets.notes[k],
  };
}

/**
 * A line with links or emphasis inside it: each `{name}` in the template is
 * replaced by the node given for it, so each language keeps its own order.
 * For server pages and client components alike.
 */
export function withParts(template: string, parts: Record<string, ReactNode>): ReactNode {
  return template.split(/(\{\w+\})/).map((piece, i) => {
    const name = /^\{(\w+)\}$/.exec(piece)?.[1];
    return createElement(Fragment, { key: i }, name && name in parts ? parts[name] : piece);
  });
}
