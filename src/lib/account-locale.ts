import "server-only";
import { cookies } from "next/headers";
import { isLocale, type Locale } from "@/i18n/config";
import { LANG_COOKIE } from "@/lib/lang-cookie";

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
