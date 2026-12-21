"use client";

import Link from "next/link";
import { useHydrated, useStoredValues } from "@/lib/client-store";
import { decimalMarkFor } from "@/lib/calculator";
import { formatMoney } from "@/lib/money";
import { PHONE_KEYS, phoneLines } from "@/lib/phone-features";
import { PAGE_ICONS } from "@/components/pageIcons";
import { IconQuestion } from "@/components/icons";
import { localePath } from "@/i18n/config";
import { useAppText } from "@/components/AppText";

/** The rest of Mizan, each a tap away, for anyone who has not used it yet. */
const MORE = [
  { key: "fitr", icon: "fitr", title: "Zakat al-Fitr", status: "For each person, before the Eid prayer", href: "/zakat-al-fitr" },
  { key: "missed", icon: "missed", title: "Years I did not pay", status: "Add them up, and pay a little each month", href: "/missed-years" },
  { key: "who", icon: "who", title: "Who can receive zakat", status: "Your aunt, a neighbour, the mosque?", href: "/who-can-receive" },
  { key: "debts", icon: "debts", title: "Money lent and borrowed", status: "Write it down in ten seconds", href: "/debts" },
  { key: "interest", icon: "interest", title: "Interest from a bank", status: "Set it aside and give it away", href: "/interest" },
  { key: "fasts", icon: "fasts", title: "Fasts I missed", status: "Make them up, or give instead", href: "/fasts" },
  { key: "ask", icon: "ask", title: "Ask a question", status: "Every answer, with where it comes from", href: "/ask" },
];

/** The tiles whose pages read in every language. */
const TRANSLATED = ["fitr", "missed", "who", "debts", "interest", "fasts", "ask"] as const;

/**
 * Signed in, the rest of Mizan is still here: what the phone's tools are
 * keeping (from the one registry, with where each stands), then the tools
 * not used yet. Nothing here asks for anything to be typed.
 */
export default function EverythingElse({ currency }: { currency: string }) {
  const hydrated = useHydrated();
  const phone = useStoredValues(PHONE_KEYS);
  const { locale, t } = useAppText();
  const intl = hydrated ? navigator.language : "en";
  const ctx = {
    today: new Date(),
    money: (n: number) => formatMoney(n, currency, intl),
    decimal: decimalMarkFor(intl),
    intl,
  };
  // What the phone keeps is written in English, by the English tools; in
  // another language, only the pages that read in it.
  const english = locale === "en";
  const kept = hydrated && english ? phoneLines(phone, ctx) : [];
  const keptPaths = new Set(kept.map((l) => l.href));
  const rows = english
    ? [
        ...kept.map((l) => ({ ...l, kept: true })),
        ...MORE.filter((m) => !keptPaths.has(m.href) && !kept.some((l) => l.key === m.key)).map((m) => ({ ...m, kept: false })),
      ]
    : MORE.filter((m) => (TRANSLATED as readonly string[]).includes(m.key)).map((m) => ({
        ...m,
        title: t.home.more[m.key as (typeof TRANSLATED)[number]],
        href: localePath(locale, m.href),
        kept: false,
      }));

  return (
    <section aria-labelledby="else-title">
      <h2 id="else-title" className="font-serif text-xl text-ink">
        {t.home.everythingElse}
      </h2>
      {/* Two tiles to a row, even on a phone: half the scrolling of a list. */}
      <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {rows.map(({ key, icon, title, status, href, kept: isKept }) => {
          const Icon = PAGE_ICONS[icon] ?? IconQuestion;
          return (
            <li key={key}>
              <Link
                href={href}
                className={
                  "flex h-full min-h-[96px] flex-col gap-2 border px-3 py-3 transition hover:border-pine " +
                  (isKept ? "border-pine/40 bg-pine/5" : "border-mist bg-surface")
                }
              >
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-pine/30 bg-pine/5 text-pine"
                  aria-hidden
                >
                  <Icon className="h-5 w-5" />
                </span>
                <span className="block text-base font-medium leading-snug text-ink">{title}</span>
                {isKept ? <span className="block text-sm text-sage nums">{status}</span> : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
