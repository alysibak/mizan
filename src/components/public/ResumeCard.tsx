"use client";

import type { ComponentType } from "react";
import Link from "next/link";
import { IconQuestion, IconYear } from "@/components/icons";
import { PAGE_ICONS } from "@/components/pageIcons";
import { useVisitorCurrency } from "@/components/public/VisitorCurrency";
import { decimalMarkFor, parseAmount } from "@/lib/calculator";
import { useHydrated, useStoredValue, useStoredValues } from "@/lib/client-store";
import { MISSED_KEY, missedZakat, parseTally, tallyAmounts } from "@/lib/missed";
import { formatMoney } from "@/lib/money";
import { PHONE_KEYS, phoneLines, type PhoneWords } from "@/lib/phone-features";
import { LOCALE_INFO, fmt, isLocalizedPath, localePath, type Locale } from "@/i18n/config";

export interface ResumeLabels {
  title: string;
  continue: string;
  /** "Still to give: {amount}". */
  stillToGive: string;
  allGiven: string;
  missed: string;
  /** "See all of it in My zakat". */
  seeAll: string;
  /** What the phone's other tools keep, in My zakat's words. */
  lines: PhoneWords;
  /** " (in English)", after a tool whose page is in English only. */
  inEnglish: string;
}

interface Row {
  key: string;
  Icon: ComponentType<{ className?: string }>;
  title: string;
  status: string;
  href: string;
}

/**
 * For someone coming back: the other tools that remember something (years
 * being caught up on, and the rest of the registry), each a tap from where
 * they stopped, in the page's language where the tool's page is. Their
 * zakat itself is in the welcome card above (WelcomeBack). Read from this
 * browser only; shows nothing to a first-time visitor.
 */
export default function ResumeCard({ locale, labels }: { locale: Locale; labels: ResumeLabels }) {
  const hydrated = useHydrated();
  const [currency] = useVisitorCurrency();
  const missedRaw = useStoredValue(MISSED_KEY);
  const phone = useStoredValues(PHONE_KEYS);
  if (!hydrated) return null;

  const intl = LOCALE_INFO[locale].intl;
  const rows: Row[] = [];
  const left = (due: number, given: number, money: (n: number) => string) =>
    due - given > 0.005 ? fmt(labels.stillToGive, { amount: money(due - given) }) : labels.allGiven;

  // Years being caught up on.
  const tally = parseTally(missedRaw);
  const decimal = decimalMarkFor(intl);
  const missed = missedZakat(tallyAmounts(tally, decimal), tally.months);
  if (missed.valid) {
    const money = (n: number) => formatMoney(n, currency, intl);
    rows.push({
      key: "missed",
      Icon: IconYear,
      title: labels.missed,
      status: left(missed.total, parseAmount(tally.given, decimal), money),
      href: localePath(locale, "/missed-years"),
    });
  }

  // The other tools that remember something, from the one registry, in My
  // zakat's words; a tool whose page is in English only says so.
  const ctx = { today: new Date(), money: (n: number) => formatMoney(n, currency, intl), decimal, intl };
  for (const line of phoneLines(phone, ctx, labels.lines)) {
    if (line.key === "missed") continue; // already above, in the page's words
    const translated = locale === "en" || isLocalizedPath(line.href);
    rows.push({
      ...line,
      title: translated ? line.title : line.title + labels.inEnglish,
      href: translated ? localePath(locale, line.href) : line.href,
      Icon: PAGE_ICONS[line.icon] ?? IconQuestion,
    });
  }

  if (!rows.length) return null;
  return (
    <section className="border-2 border-pine/40 bg-pine/5 p-4" aria-labelledby="resume-title">
      <h2 id="resume-title" className="font-serif text-xl text-ink">
        {labels.title}
      </h2>
      <ul className="mt-3 space-y-2">
        {rows.map(({ key, Icon, title, status, href }) => (
          <li key={key}>
            <Link
              href={href}
              className="group flex items-center gap-3 border border-mist bg-surface px-3 py-2.5 transition hover:border-pine"
            >
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-pine/30 bg-pine/5 text-pine"
                aria-hidden
              >
                <Icon className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-base font-medium text-ink nums">{title}</span>
                <span className="block text-sm text-sage nums">{status}</span>
              </span>
              <span className="shrink-0 text-sm font-medium text-pine">
                {labels.continue}
                <span className="ms-1 inline-block transition group-hover:translate-x-0.5 rtl:rotate-180" aria-hidden>
                  →
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Link href={localePath(locale, "/my")} className="mt-3 inline-flex items-center gap-1 text-base font-medium text-pine hover:underline">
        {labels.seeAll}
        <span aria-hidden className="inline-block rtl:-scale-x-100">
          →
        </span>
      </Link>
    </section>
  );
}
