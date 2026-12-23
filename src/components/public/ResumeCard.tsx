"use client";

import type { ComponentType } from "react";
import Link from "next/link";
import { IconArrow, IconQuestion, IconYear } from "@/components/icons";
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
 * zakat itself is in the welcome panel (WelcomeBack). Read from this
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
    <section aria-labelledby="resume-title">
      <h2 id="resume-title" className="font-serif text-h2 text-ink">
        {labels.title}
      </h2>
      {/* Register rows: the tool, where it stands, and the way back in. */}
      <ul className="mt-3 divide-y divide-mist border-y border-mist">
        {rows.map(({ key, Icon, title, status, href }) => (
          <li key={key}>
            <Link href={href} className="row group">
              <Icon className="h-6 w-6 text-sage" />
              <span className="min-w-0">
                <span className="row-title nums">{title}</span>
                <span className="mt-0.5 block text-sm text-sage nums">{status}</span>
              </span>
              <span className="flex items-center gap-1.5 text-label font-semibold text-pine">
                {labels.continue}
                <IconArrow className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Link
        href={localePath(locale, "/my")}
        className="mt-2 inline-flex min-h-[44px] items-center gap-1.5 text-label font-semibold text-pine hover:underline"
      >
        {labels.seeAll}
        <IconArrow className="h-4 w-4" />
      </Link>
    </section>
  );
}
