"use client";

import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import appEn, { type AppMessages } from "@/i18n/app/en";
import { appFormats, plural, withParts } from "@/i18n/app/formats";
import { setErrorWords } from "@/lib/client-fetch";

interface AppTextValue {
  locale: Locale;
  /** For Intl number formatting. */
  intl: string;
  /** For dates (readableDay). */
  dates: string;
  t: AppMessages;
}

const ENGLISH: AppTextValue = { locale: "en", ...appFormats("en"), t: appEn };
const AppTextContext = createContext<AppTextValue>(ENGLISH);

/**
 * The account's language for the client components under it, and for the
 * server's English messages on the way to the page.
 */
export function AppText({ locale, t, children }: { locale: Locale; t: AppMessages; children: ReactNode }) {
  const value = useMemo(() => ({ locale, ...appFormats(locale), t }), [locale, t]);
  useEffect(() => {
    if (locale === "en") return;
    setErrorWords({ exact: t.errors, tooMany: t.tooMany });
    return () => setErrorWords(null);
  }, [locale, t]);
  return <AppTextContext.Provider value={value}>{children}</AppTextContext.Provider>;
}

export function useAppText(): AppTextValue {
  return useContext(AppTextContext);
}

/** For client components; server pages import these from `@/i18n/app/formats`. */
export { plural, withParts };

/**
 * A part of the account not translated yet: English, laid out left to right,
 * with a line in the account's language saying so. Its buttons ("Show",
 * "Save") stay in English with it.
 */
export function InEnglish({ children }: { children: ReactNode }) {
  const { locale, t } = useAppText();
  if (locale === "en") return <>{children}</>;
  return (
    <>
      <p className="mb-4 border-s-2 border-brass ps-3 text-sm text-sage print:hidden">{t.common.englishOnly}</p>
      <div lang="en" dir="ltr" className="in-english">
        <AppTextContext.Provider value={ENGLISH}>{children}</AppTextContext.Provider>
      </div>
    </>
  );
}
