import { LOCALE_INFO, type Locale } from "@/i18n/config";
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
