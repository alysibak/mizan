"use client";

import Link from "next/link";
import { useHydrated, useStoredValues } from "@/lib/client-store";
import { decimalMarkFor } from "@/lib/calculator";
import { formatMoney } from "@/lib/money";
import { PHONE_KEYS, phoneLines } from "@/lib/phone-features";
import { PAGE_ICONS } from "@/components/pageIcons";
import { IconDome, IconQuestion } from "@/components/icons";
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
export default function EverythingElse({
  currency,
  desk = null,
}: {
  currency: string;
  /** The mosque needs desk this person runs, found from Home. */
  desk?: { title: string; detail: string } | null;
}) {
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
      <h2 id="else-title" className="font-serif text-h2 text-ink">
        {t.home.everythingElse}
      </h2>
      {/* A quiet list, two to a row even on a phone: every tool a tap away,
          none of them asking for attention. */}
      <ul className="mt-3 grid grid-cols-2 gap-x-5 sm:grid-cols-3 lg:grid-cols-4">
        {desk ? (
          <li className="col-span-2 border-t border-mist sm:col-span-3 lg:col-span-4">
            <Link href="/partner" className="flex min-h-[56px] items-center gap-3 py-2.5 text-ink transition-colors hover:text-pine">
              <IconDome className="h-5 w-5 shrink-0 text-pine" />
              <span className="min-w-0">
                <span className="block text-label font-semibold">{desk.title}</span>
                <span className="block text-sm text-sage">{desk.detail}</span>
              </span>
            </Link>
          </li>
        ) : null}
        {rows.map(({ key, icon, title, status, href, kept: isKept }) => {
          const Icon = PAGE_ICONS[icon] ?? IconQuestion;
          return (
            <li key={key} className="border-t border-mist">
              <Link href={href} className="flex min-h-[52px] items-start gap-3 py-3 text-ink transition-colors hover:text-pine">
                <Icon className="mt-px h-5 w-5 shrink-0 text-sage" />
                <span className="min-w-0">
                  <span className="block text-label leading-snug">{title}</span>
                  {isKept ? <span className="mt-0.5 block text-sm text-sage nums">{status}</span> : null}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
