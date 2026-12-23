"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { LOCALE_INFO, isLocale, localePath, splitLocale, type Locale } from "@/i18n/config";
import { TROUBLE_EN, type TroubleWords } from "@/i18n/trouble";
import { LANG_COOKIE } from "@/lib/lang-cookie";

/** The language of the address asked for; where it has none, the one last read on this device. */
function readersLocale(): Locale {
  const { locale } = splitLocale(window.location.pathname);
  if (locale !== "en") return locale;
  const last = document.cookie.split("; ").find((c) => c.startsWith(`${LANG_COOKIE}=`));
  const saved = last?.slice(LANG_COOKIE.length + 1);
  return isLocale(saved) ? saved : "en";
}

const unchanging = () => () => {};

/**
 * Shown in place of a page that is not there, broke, or needs a connection.
 * Most people who meet it have no account, so it leads to the home page (a
 * signed-in person's is their ledger), never to a page behind a sign-in.
 * Plain links on purpose: each loads its page anew, which works where the
 * page's own scripts are what is missing. An empty address is the one asked
 * for, also where the service worker shows this in its place.
 */
export default function TroublePage({
  kind,
  reference,
  words,
}: {
  kind: "missing" | "broken" | "offline";
  /** The error's digest, which matches the server's log line. */
  reference?: string;
  /** Every language, where there is no fetching them; else they are fetched when this is shown. */
  words?: Record<Locale, TroubleWords>;
}) {
  const reader = useSyncExternalStore(unchanging, readersLocale, () => "en" as const);
  const [all, setAll] = useState(words);
  useEffect(() => {
    if (all || reader === "en") return;
    // Out of reach as well: it stays in English.
    import("@/i18n/trouble-words").then((m) => setAll(m.TROUBLE)).catch(() => {});
  }, [all, reader]);
  const locale = all ? reader : "en";
  const { dir } = LOCALE_INFO[locale];
  const w = all?.[locale] ?? TROUBLE_EN;
  return (
    <main
      lang={locale}
      dir={dir}
      className={
        "mx-auto flex min-h-[100dvh] max-w-xl flex-col justify-center px-6 py-16" + (dir === "rtl" ? " script-arabic" : "")
      }
    >
      <p className="font-serif text-xl text-ink">Mizan</p>
      <h1 className="mt-6 font-serif text-3xl text-ink">{w[kind]}</h1>
      <p className="mt-4 leading-relaxed text-sage">{w[`${kind}Body`]}</p>
      {reference ? (
        <p className="mt-3 font-mono text-xs text-sage" dir="ltr">
          {reference}
        </p>
      ) : null}
      <div className="mt-8 flex flex-wrap gap-3">
        {kind === "missing" ? null : (
          <a href="" className="btn-primary">
            {w.again}
          </a>
        )}
        <a href={localePath(reader, "/")} className={kind === "missing" ? "btn-primary" : "btn-ghost"}>
          {w.home}
        </a>
        {kind === "missing" ? (
          <a href={localePath(reader, "/calculator")} className="btn-ghost">
            {w.calculator}
          </a>
        ) : null}
      </div>
    </main>
  );
}
