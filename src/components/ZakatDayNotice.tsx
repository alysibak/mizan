"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { setStoredValue, useHydrated, useStoredValue } from "@/lib/client-store";
import { MY_KEY, daysUntil, hijriYearOf, nextZakatDay, parseMy } from "@/lib/my-zakat";
import { LOCALE_INFO, daysText, fmt, localePath, splitLocale, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";

const ENGLISH = {
  today: "Today is your zakat day.",
  soon: "Your zakat day is in {days}.",
  open: "Open My zakat",
  hide: "Hide until next year",
};

const DISMISSED_KEY = "mizan-zakat-day-notice";
/** How many days ahead the notice starts showing. */
const AHEAD = 14;

/**
 * A line at the top of every page once the visitor's zakat day is near, so
 * the site reminds them rather than waiting to be opened. Dismissed until
 * the next zakat day, and gone once this one's zakat is given and the year
 * closed. In the page's language.
 */
export default function ZakatDayNotice({
  locale = "en",
  words = ENGLISH,
}: {
  locale?: Locale;
  words?: Messages["my"]["notice"];
}) {
  const hydrated = useHydrated();
  const pathname = usePathname();
  const my = parseMy(useStoredValue(MY_KEY));
  const dismissed = useStoredValue(DISMISSED_KEY);
  if (!hydrated || !my.zakatDay || splitLocale(pathname ?? "/").path === "/my") return null;
  const today = new Date();
  const next = nextZakatDay(my.zakatDay, today);
  const day = next.toISOString().slice(0, 10);
  const left = daysUntil(next, today);
  const closed = my.history.some((h) => h.closed === day && h.hijriYear === hijriYearOf(today));
  if (left > AHEAD || closed || dismissed === day) return null;

  return (
    <div className="relative z-40 flex items-center gap-3 bg-pine px-gutter py-2.5 text-sm text-surface print:hidden" role="status">
      <p className="min-w-0 flex-1">
        <span className="font-medium">
          {left === 0 ? words.today : fmt(words.soon, { days: daysText(left, LOCALE_INFO[locale].intl) })}
        </span>{" "}
        <Link href={localePath(locale, "/my")} className="whitespace-nowrap font-medium underline underline-offset-2">
          {words.open}
        </Link>
      </p>
      <button
        type="button"
        className="flex h-9 w-9 shrink-0 items-center justify-center text-xl leading-none text-surface/80 hover:text-surface"
        aria-label={words.hide}
        onClick={() => setStoredValue(DISMISSED_KEY, day)}
      >
        ×
      </button>
    </div>
  );
}
