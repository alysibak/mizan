"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { IconArrow, IconCheckCircle, IconGiving, IconQuestion } from "@/components/icons";
import { useSignedIn } from "@/components/useSignedIn";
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

/** The pages most people come for, with the Menu's pictures. */
const PLACES = [
  { path: "/guide", word: "guide", Icon: IconCheckCircle },
  { path: "/who-can-receive", word: "who", Icon: IconGiving },
  { path: "/ask", word: "ask", Icon: IconQuestion },
] as const;

/**
 * Line heights for each script, as LanguageFrame sets them. Its faces are not
 * loaded here: the letters are the phone's own, so nothing is scaled to them.
 */
const SCRIPT: Partial<Record<Locale, string>> = {
  ar: "script-arabic",
  ur: "script-arabic script-urdu",
  bn: "script-bengali",
};

const QUIET =
  "inline-flex min-h-[44px] items-center text-label font-semibold text-pine underline decoration-pine/40 decoration-1 underline-offset-[0.25em] hover:decoration-pine";

/**
 * Shown in place of a page that is not there, broke, or needs a connection.
 * Most people who meet it have no account, so it leads home, and to the
 * account only for someone signed in; offline it is home for everyone, as an
 * account's pages are never kept on the phone.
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
  const signedIn = useSignedIn();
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
  const home = localePath(reader, "/");
  const account = signedIn && kind !== "offline";
  const wayOn = (
    <a href={account ? "/dashboard" : home} className={kind === "missing" ? "btn-primary px-6" : QUIET}>
      {account ? w.account : w.home}
    </a>
  );
  return (
    <div lang={locale} dir={dir} className="min-h-screen">
      {/* The name where it sits on every other page; the menu and the rest of
          the header would add their weight to every page this travels with. */}
      <header className="border-b border-mist print:hidden">
        <div className="mx-auto flex max-w-6xl items-center px-gutter py-2 md:px-10 md:py-3">
          <a href={home} className="inline-flex min-h-[44px] items-center font-serif text-[1.625rem] tracking-tight text-ink">
            Mizan
          </a>
        </div>
      </header>
      <main className={`mx-auto max-w-6xl px-gutter pb-16 pt-9 md:px-10 md:pt-16 ${SCRIPT[locale] ?? ""}`}>
        <div className="max-w-xl">
          <h1 className={`text-h1 text-ink sm:text-h1-lg ${SCRIPT[locale] ? "font-semibold" : "font-serif"}`}>{w[kind]}</h1>
          <p className="mt-3 text-base leading-relaxed text-sage">{w[`${kind}Body`]}</p>
          {reference ? (
            <p className="mt-3 text-sm tabular-nums text-sage" dir="ltr">
              {reference}
            </p>
          ) : null}
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2">
            {kind === "missing" ? null : (
              <a href="" className="btn-primary px-6">
                {w.again}
              </a>
            )}
            {wayOn}
          </div>
          {kind === "missing" ? (
            <ul className="mt-12 border-t border-mist">
              {PLACES.map(({ path, word, Icon }) => (
                <li key={path} className="border-b border-mist">
                  <a href={localePath(reader, path)} className="group flex min-h-[64px] items-center gap-4 py-3">
                    <Icon className="h-6 w-6 shrink-0 text-sage" />
                    <span className="min-w-0 flex-1 break-words text-base font-semibold text-ink">{w[word]}</span>
                    <IconArrow className="h-5 w-5 shrink-0 text-pine transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </main>
    </div>
  );
}
