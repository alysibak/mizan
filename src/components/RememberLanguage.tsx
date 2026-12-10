"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { isLocalizedPath, splitLocale, type Locale } from "@/i18n/config";
import { LANG_COOKIE } from "@/lib/lang-cookie";

/** Keeps the language this device last read Mizan in, for the account pages. */
export function rememberLanguage(locale: Locale) {
  document.cookie = `${LANG_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
}

/**
 * Remembers the page's language. With `onlyTranslated`, only on a page that
 * exists in every language: an English-only tool says nothing about the
 * language its reader wants.
 */
export default function RememberLanguage({
  locale,
  onlyTranslated = false,
}: {
  locale: Locale;
  onlyTranslated?: boolean;
}) {
  const pathname = usePathname();
  useEffect(() => {
    if (onlyTranslated && !isLocalizedPath(splitLocale(pathname ?? "/").path)) return;
    rememberLanguage(locale);
  }, [locale, onlyTranslated, pathname]);
  return null;
}
