import "server-only";
import { cookies } from "next/headers";
import { isLocale, type Locale } from "@/i18n/config";
import { appMessagesFor } from "@/i18n/app";
import { appFormats } from "@/i18n/app/formats";
import { messagesFor } from "@/i18n/messages";
import type { CalcFieldKey, LedgerLabels } from "@/lib/calculator";
import type { AccountKey } from "@/lib/accounts";
import { LANG_COOKIE } from "@/lib/lang-cookie";
import { getUserSettings } from "@/lib/session";

/** The language this device last read Mizan in, if it has one. */
export async function deviceLocale(): Promise<Locale | null> {
  const value = (await cookies()).get(LANG_COOKIE)?.value;
  return isLocale(value) ? value : null;
}

/** The account's language: chosen in Settings, else this device's, else English. */
export async function accountLocale(saved?: string | null): Promise<Locale> {
  if (isLocale(saved)) return saved;
  return (await deviceLocale()) ?? "en";
}

/**
 * For a page that an emailed link opens: the language this device last read
 * Mizan in, like signing in. A phone new to Mizan has none, so there the page
 * goes on in the account's, as the email did.
 */
export async function linkLocale(ownerId: string | null): Promise<Locale> {
  const device = await deviceLocale();
  if (device || !ownerId) return device ?? "en";
  return accountLocale((await getUserSettings(ownerId)).locale);
}

/** The account's language, its words, and the Intl tags for its money and dates. */
export async function accountText(saved?: string | null) {
  const locale = await accountLocale(saved);
  return { locale, t: appMessagesFor(locale), ...appFormats(locale) };
}

/**
 * The calculator's lines as the calculator names them in this language, for
 * figures brought in from this phone. English keeps the ledger's own names.
 */
export function ledgerLabels(locale: Locale): LedgerLabels {
  if (locale === "en") return {};
  const { calc } = messagesFor(locale);
  return {
    fields: Object.fromEntries(Object.entries(calc.fields).map(([key, field]) => [key, field.label])) as Partial<
      Record<CalcFieldKey, string>
    >,
    accounts: Object.fromEntries(Object.entries(calc.accounts.kinds).map(([key, kind]) => [key, kind.label])) as Partial<
      Record<AccountKey, string>
    >,
    debts: appMessagesFor(locale).begin.debtsNow,
  };
}
