import type { HawlStatus, HijriCalendar } from "@/lib/hijri";
import { formatHijri } from "@/lib/hijri";
import { weekdayDay } from "@/lib/dates";
import type { AppMessages } from "@/i18n/app/en";
import { hijriWords, plural } from "@/i18n/app/formats";

/**
 * The zakat year as a line, from the last zakat day to the next: the part
 * gone in ink, a pine dot for today, a brass diamond for the zakat day. The
 * words lead with what matters, the days left, then the day itself in the
 * Islamic calendar and the everyday one.
 */
export default function YearLine({
  hawl,
  calendar,
  t,
  intl,
  dates,
  tone = "night",
}: {
  hawl: HawlStatus;
  calendar: HijriCalendar;
  t: AppMessages;
  intl: string;
  dates: string;
  /** On the night panel, or on the page. */
  tone?: "night" | "page";
}) {
  const h = t.home;
  const daysPast = hawl.isComplete ? Math.max(0, hawl.elapsedDays - hawl.totalDays) : 0;
  const lead = !hawl.isComplete
    ? plural(h.daysLeft, hawl.remainingDays, intl)
    : daysPast === 0
      ? h.hero.today
      : plural(h.hero.ago, daysPast, intl);
  const pct = Math.round(Math.min(1, Math.max(0, hawl.progress)) * 1000) / 10;
  const night = tone === "night";
  // Today's dot stops short of the diamond rather than sit on it; once the
  // day has come, the full line and the words say so, and the dot goes.
  const dot = hawl.isComplete ? null : `min(calc(${pct}% - 5px), calc(100% - 34px))`;

  return (
    <div>
      <p className="text-label font-semibold text-ink">{lead}</p>
      {/* Each date keeps whole on a line, and breaks only when wider than the line (large text). */}
      <p className="mt-0.5 text-sm text-sage">
        <span className="inline-block">{formatHijri(hawl.dueDate, calendar, hijriWords(t))}</span>
        {"\u00a0· "}
        <span className="inline-block">{weekdayDay(hawl.dueDate, dates)}</span>
      </p>
      <div aria-hidden className="relative mt-4 h-3">
        <span className={"absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 rounded-full " + (night ? "bg-white/20" : "bg-mist")} />
        <span className="absolute start-0 top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-ink" style={{ width: `${pct}%` }} />
        {dot ? (
          <span
            className={"absolute top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-pine ring-2 " + (night ? "ring-night" : "ring-porcelain")}
            style={{ insetInlineStart: dot }}
          />
        ) : null}
        <span
          className={"absolute end-px top-1/2 h-[9px] w-[9px] -translate-y-1/2 rotate-45 bg-brass ring-2 " + (night ? "ring-night" : "ring-porcelain")}
        />
      </div>
    </div>
  );
}
