import { LOCALE_INFO, type Locale } from "@/i18n/config";

/**
 * The Intl tags for the account's numbers and dates. English keeps the day
 * before the month ("1 Mar 2026"), as the account always has.
 */
export function appFormats(locale: Locale): { intl: string; dates: string } {
  const { intl } = LOCALE_INFO[locale];
  return { intl, dates: locale === "en" ? "en-GB" : intl };
}
