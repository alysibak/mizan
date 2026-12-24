"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LOCALES, LOCALE_INFO, localePath, type Locale } from "@/i18n/config";
import { sendJson } from "@/lib/client-fetch";
import { useAppText } from "./AppText";
import { rememberLanguage } from "./RememberLanguage";
import { IconGlobe, IconTick } from "./icons";
import { keepListInView } from "./keep-in-view";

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
    <details ref={ref} className="relative" onToggle={(e) => keepListInView(e.currentTarget)}>
      <summary className="flex min-h-[44px] cursor-pointer list-none items-center gap-1.5 text-sm text-sage hover:text-ink [&::-webkit-details-marker]:hidden">
        <IconGlobe className="h-5 w-5" />
        <span className="sr-only">{t.common.language}: </span>
        <span lang={locale}>{LOCALE_INFO[locale].name}</span>
      </summary>
      <ul className="absolute end-0 top-full z-50 mt-1 min-w-[min(12rem,calc(100vw-1rem))] max-w-[calc(100vw-1rem)] overflow-hidden rounded-card border border-mist bg-surface py-1 shadow-lift">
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
                "flex min-h-[44px] w-full items-center justify-between gap-4 px-4 py-2.5 text-start text-base " +
                (l === locale ? "font-semibold text-pine" : "text-ink hover:bg-paper")
              }
            >
              {LOCALE_INFO[l].name}
              {l === locale ? <IconTick className="h-5 w-5 shrink-0" /> : null}
            </button>
          </li>
        ))}
      </ul>
      {error ? (
        <p role="alert" className="absolute end-0 top-full z-50 mt-1 w-56 max-w-[calc(100vw-1rem)] rounded-card border border-mist bg-surface p-3 text-sm text-danger shadow-lift">
          {error}
        </p>
      ) : null}
    </details>
  );
}

/**
 * Settings' choice of language: every language by its own name, a line each,
 * the one in use ticked.
 */
export function LanguageSettings({ save }: { save: boolean }) {
  const { locale, t, busy, error, choose } = useChooseLanguage(save);
  return (
    <div>
      <p className="text-base text-sage">{t.settings.languageHelp}</p>
      <ul className="mt-3 grid gap-x-8 sm:grid-cols-2">
        {LOCALES.map((l) => (
          <li key={l} className="border-t border-mist first:border-t-0 sm:[&:nth-child(2)]:border-t-0">
            <button
              type="button"
              lang={l}
              aria-pressed={l === locale}
              disabled={busy}
              onClick={() => void choose(l)}
              className={
                "flex min-h-[52px] w-full items-center justify-between gap-3 text-start text-base transition-colors disabled:opacity-60 " +
                (l === locale ? "font-semibold text-pine" : "text-ink hover:text-pine")
              }
            >
              {LOCALE_INFO[l].name}
              {l === locale ? <IconTick className="h-5 w-5 shrink-0" /> : null}
            </button>
          </li>
        ))}
      </ul>
      {error ? (
        <p role="alert" className="mt-3 text-base text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/**
 * The frame of the pages for signing in and up: a hairline header with the
 * name, leading home in this language, and the language; then the page,
 * start-aligned in a column a form reads well in.
 */
export function AccountFrame({ children }: { children: React.ReactNode }) {
  const { locale } = useAppText();
  return (
    <div className="flex min-h-[100dvh] flex-col bg-porcelain">
      <header className="border-b border-mist pt-[env(safe-area-inset-top)]">
        {/* At large text on a small phone the language takes a line of its own, at the end. */}
        <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-x-4 px-gutter py-1 md:px-10">
          <Link
            href={localePath(locale, "/")}
            className="inline-flex min-h-[44px] items-center font-serif text-[1.375rem] text-ink"
          >
            Mizan
          </Link>
          <div className="ms-auto">
            <LanguagePicker />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-2xl flex-1 px-gutter pb-16 pt-8 md:px-10 md:pt-14">
        <div className="max-w-md">{children}</div>
      </main>
    </div>
  );
}
