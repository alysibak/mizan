"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LOCALES, LOCALE_INFO, localePath, type Locale } from "@/i18n/config";
import { sendJson } from "@/lib/client-fetch";
import { useAppText } from "./AppText";
import { rememberLanguage } from "./RememberLanguage";
import { IconGlobe } from "./icons";

/**
 * Switches the account's pages to another language: on this device, and for
 * the account itself when `save` (signed in, and not the shared demo), so
 * every device it signs in on follows. The page then reloads its words.
 */
function useChooseLanguage(save: boolean) {
  const { locale, t } = useAppText();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function choose(next: Locale) {
    if (next === locale || busy) return;
    setError(null);
    setBusy(true);
    if (save) {
      const res = await sendJson("/api/settings/language", "POST", { locale: next }, t.settings.couldNotChange);
      if (!res.ok) {
        setBusy(false);
        setError(res.error);
        return;
      }
    }
    rememberLanguage(next);
    router.refresh();
    setBusy(false);
  }

  return { locale, t, busy, error, choose };
}

/**
 * The language, in a menu at the top of the sign-in pages and setup: each
 * language by its own name, so it can be found by someone who cannot read
 * the one on screen.
 */
export function LanguagePicker({ save = false }: { save?: boolean }) {
  const { locale, t, busy, error, choose } = useChooseLanguage(save);
  const ref = useRef<HTMLDetailsElement>(null);

  // Close on a click elsewhere or Escape, as a menu does.
  useEffect(() => {
    function close(e: Event) {
      const menu = ref.current;
      if (!menu?.open) return;
      if (e instanceof KeyboardEvent) {
        if (e.key !== "Escape") return;
        menu.open = false;
        menu.querySelector("summary")?.focus();
        return;
      }
      if (!menu.contains(e.target as Node)) menu.open = false;
    }
    document.addEventListener("click", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", close);
    };
  }, []);

  return (
    <details ref={ref} className="relative">
      <summary className="flex min-h-[44px] cursor-pointer list-none items-center gap-1.5 text-sm text-sage hover:text-ink [&::-webkit-details-marker]:hidden">
        <IconGlobe className="h-5 w-5" />
        <span className="sr-only">{t.common.language}: </span>
        <span lang={locale}>{LOCALE_INFO[locale].name}</span>
      </summary>
      <ul className="absolute end-0 top-full z-50 mt-1 min-w-[12rem] border border-mist bg-paper py-1 shadow-lg">
        {LOCALES.map((l) => (
          <li key={l}>
            <button
              type="button"
              lang={l}
              aria-current={l === locale ? "true" : undefined}
              disabled={busy}
              onClick={() => {
                if (ref.current) ref.current.open = false;
                void choose(l);
              }}
              className={
                "block min-h-[44px] w-full px-4 py-3 text-start text-base " +
                (l === locale ? "bg-pine/5 font-medium text-pine" : "text-ink hover:bg-mist/40")
              }
            >
              {LOCALE_INFO[l].name}
            </button>
          </li>
        ))}
      </ul>
      {error ? (
        <p role="alert" className="absolute end-0 top-full mt-1 w-56 border border-mist bg-paper p-3 text-sm text-danger shadow-lg">
          {error}
        </p>
      ) : null}
    </details>
  );
}

/** Settings' choice of language: every language by its own name, as big buttons. */
export function LanguageSettings({ save }: { save: boolean }) {
  const { locale, t, busy, error, choose } = useChooseLanguage(save);
  return (
    <div>
      <p className="text-base text-sage">{t.settings.languageHelp}</p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        {LOCALES.map((l) => (
          <button
            key={l}
            type="button"
            lang={l}
            aria-pressed={l === locale}
            disabled={busy}
            onClick={() => void choose(l)}
            className={
              "min-h-[48px] border px-4 py-2 text-start text-base transition " +
              (l === locale
                ? "border-pine bg-pine/5 font-medium text-pine"
                : "border-mist text-ink hover:border-pine/50 disabled:opacity-60")
            }
          >
            {LOCALE_INFO[l].name}
          </button>
        ))}
      </div>
      {error ? (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** The top of the sign-in pages: the name, leading home in this language, and the language. */
export function AccountTop() {
  const { locale } = useAppText();
  return (
    <div className="mb-6 flex items-center justify-between gap-4">
      <Link
        href={localePath(locale, "/")}
        className="inline-flex min-h-[44px] items-center font-serif text-xl text-ink"
      >
        Mizan
      </Link>
      <LanguagePicker />
    </div>
  );
}
