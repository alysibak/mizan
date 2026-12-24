"use client";

import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { addDays, readableDay } from "@/lib/dates";
import { trendShape, type MoveKind, type TrendStep } from "@/lib/trend";
import { fmt } from "@/i18n/config";
import { plural } from "@/i18n/app/formats";
import type { Plural } from "@/i18n/app/en";
import { Money } from "@/components/home/Money";
import { plainMoney } from "@/components/plain-money";

export interface TrendLabels {
  /** The stretch drawn: "This zakat year". */
  title: string;
  /** Read out for the drawing: "{start} on {from}, {now} today". */
  summary: string;
  /** The fold that lists each change: the drawing as a table. */
  changes: string;
  today: string;
  /** Beside a holding's name in a change, how it moved the whole. */
  added: string;
  removed: string;
  price: string;
  rate: string;
  /** The rest of a long change, folded into one line: "4 more". */
  more: Plural;
}

/** What one holding did at a step. */
export interface TrendMove {
  label: string;
  by: number;
  kind: MoveKind;
}

/** A change shows this many holdings, and folds the rest into one line when there are two or more besides. */
const SHOWN = 5;

const DAY = 86_400_000;
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY);

/**
 * What you own across the zakat year, as the register's year line: an ink
 * line in steps from the year's first day to today, each step a day the
 * figures changed, and today's pine dot at the end. No wash under it: the
 * box fits the year's figures rather than starting at nothing. Point at it, or tab to
 * it and use the arrow keys, to read the whole on any day; "Each change"
 * lists the same as a table.
 */
export default function OwnTrend({
  steps,
  moves,
  today,
  currency,
  intl,
  dates,
  labels,
}: {
  /**
   * At least two: where the year began (or, when nothing was kept before it,
   * the first day kept in it), and each change since. The line starts there.
   */
  steps: TrendStep[];
  /** For each step, what each holding did, largest first: empty when not kept. */
  moves: TrendMove[][];
  today: string;
  currency: string;
  intl: string;
  dates: string;
  labels: TrendLabels;
}) {
  const id = useId();
  const first = steps[0];
  const last = steps[steps.length - 1];
  const from = first.day;
  // Each day is a stretch of the line, so today's own stretch ends it.
  const end = addDays(today, 1);
  const span = Math.max(1, daysBetween(from, end));
  const shape = trendShape(steps, { start: from, end });
  const [day, setDay] = useState<string | null>(null);
  const plot = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLDivElement>(null);

  // The readout stays inside the drawing, however long the words or large the text.
  useLayoutEffect(() => {
    const box = tip.current;
    const frame = plot.current;
    if (!box || !frame) return;
    box.style.translate = "";
    const t = box.getBoundingClientRect();
    const f = frame.getBoundingClientRect();
    const shift = t.left < f.left ? f.left - t.left : t.right > f.right ? f.right - t.right : 0;
    if (shift) box.style.translate = `${Math.round(shift)}px 0`;
  }, [day]);

  const change = last.value - first.value;
  const money = (amount: number) => plainMoney(amount, currency, intl);
  const dayName = (d: string) => (d === today ? labels.today : readableDay(d, dates));
  const stepOn = (d: string) => {
    let at = 0;
    steps.forEach((s, i) => {
      if (s.day <= d) at = i;
    });
    return at;
  };
  // Where a day sits along the line, in percent: the middle of its stretch.
  const at = (d: string) => ((daysBetween(from, d) + 0.5) / span) * 100;

  // The days worth stopping at from the keyboard: each change, then today.
  const stops = [...new Set([...steps.map((s) => s.day), today])];

  function pointAt(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const along = (rtl ? box.right - event.clientX : event.clientX - box.left) / box.width;
    const index = Math.min(span - 1, Math.max(0, Math.floor(along * span)));
    setDay(addDays(from, index));
  }

  function onKey(event: KeyboardEvent<HTMLDivElement>) {
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const later = rtl ? "ArrowLeft" : "ArrowRight";
    const earlier = rtl ? "ArrowRight" : "ArrowLeft";
    const now = stops.indexOf(day ?? today);
    let next: string | null = null;
    if (event.key === later) next = stops[Math.min(stops.length - 1, now + 1)];
    else if (event.key === earlier) next = stops[Math.max(0, now < 0 ? stops.length - 1 : now - 1)];
    else if (event.key === "Home") next = stops[0];
    else if (event.key === "End") next = today;
    else if (event.key === "Escape") setDay(null);
    if (next) {
      event.preventDefault();
      setDay(next);
    }
  }

  const shown = day ? steps[stepOn(day)] : null;
  const shownAt = day ? at(day) : 0;
  const shownY = day ? shape.points[stepOn(day)].y : 0;
  const dot = shape.last!;

  return (
    <section aria-labelledby={id}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 id={id} className="text-label font-semibold text-sage">
          {labels.title}
        </h2>
        {Math.abs(change) >= 0.005 ? (
          <p className="whitespace-nowrap font-serif text-lg font-medium text-ink nums">
            {plainMoney(change, currency, intl, { signed: true })}
          </p>
        ) : null}
      </div>

      <div
        ref={plot}
        role="img"
        tabIndex={0}
        aria-label={fmt(labels.summary, { start: money(first.value), from: readableDay(first.day, dates), now: money(last.value) })}
        className="relative mt-4 h-24 touch-pan-y select-none md:h-28"
        onPointerMove={pointAt}
        onPointerDown={pointAt}
        // A finger lifts as it leaves: what it pointed at stays until a tap elsewhere.
        onPointerLeave={(event) => {
          if (event.pointerType !== "touch") setDay(null);
        }}
        onFocus={() => setDay((d) => d ?? today)}
        onBlur={() => setDay(null)}
        onKeyDown={onKey}
      >
        <svg
          aria-hidden
          viewBox="0 0 1000 100"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full overflow-visible rtl:-scale-x-100"
        >
          <line x1="0" x2="1000" y1="100" y2="100" className="stroke-mist" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          <path
            d={shape.line}
            fill="none"
            className="stroke-ink"
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {shown ? (
          <>
            <span aria-hidden className="absolute inset-y-0 w-px bg-sage/40" style={{ insetInlineStart: `${shownAt}%` }} />
            <span
              aria-hidden
              className="absolute h-2 w-2 rounded-full bg-pine ring-2 ring-porcelain"
              style={{ insetInlineStart: `calc(${shownAt}% - 4px)`, top: `calc(${shownY}% - 4px)` }}
            />
            <div
              ref={tip}
              aria-hidden
              className="pointer-events-none absolute bottom-full z-10 mb-2 max-w-full rounded-lg border border-mist bg-surface px-3 py-1.5 shadow-lift"
              style={shownAt <= 50 ? { insetInlineStart: `max(0px, calc(${shownAt}% - 1.5rem))` } : { insetInlineEnd: `max(0px, calc(${100 - shownAt}% - 1.5rem))` }}
            >
              <Money amount={shown.value} currency={currency} locale={intl} className="block whitespace-nowrap font-serif text-lg font-semibold text-ink" />
              <span className="block whitespace-nowrap text-sm text-sage">{dayName(day!)}</span>
            </div>
          </>
        ) : null}

        {/* Today, at the end of the line. */}
        <span
          aria-hidden
          className="absolute h-2.5 w-2.5 rounded-full bg-pine ring-2 ring-porcelain"
          style={{ insetInlineStart: `min(calc(${dot.x / 10}% - 5px), calc(100% - 10px))`, top: `calc(${dot.y}% - 5px)` }}
        />
      </div>

      {/* The line's two ends, named and with what they came to, so it reads without pointing at it. */}
      <div aria-hidden className="mt-2 flex flex-wrap justify-between gap-x-4">
        <span className="flex flex-col items-start">
          <span className="text-sm text-sage">{readableDay(from, dates)}</span>
          <Money amount={first.value} currency={currency} locale={intl} className="whitespace-nowrap font-serif text-base font-medium text-ink" />
        </span>
        <span className="ms-auto flex flex-col items-end">
          <span className="text-sm text-sage">{labels.today}</span>
          <Money amount={last.value} currency={currency} locale={intl} className="whitespace-nowrap font-serif text-base font-medium text-ink" />
        </span>
      </div>

      <details className="group mt-3">
        <summary className="inline-flex min-h-[44px] max-w-full cursor-pointer list-none items-center gap-2 text-sm font-semibold text-pine hover:text-ink [&::-webkit-details-marker]:hidden">
          <span className="min-w-0">{labels.changes}</span>
          <span aria-hidden className="text-lg leading-none transition-transform group-open:rotate-45">
            +
          </span>
        </summary>
        <ol className="border-t border-mist">
          {steps
            .map((s, i) => ({ ...s, by: i > 0 ? s.value - steps[i - 1].value : null, moves: moves[i] ?? [] }))
            .reverse()
            .map((s) => {
              const fold = s.moves.length > SHOWN + 1;
              const rest = fold ? s.moves.slice(SHOWN) : [];
              return (
                <li key={s.day} className="flex flex-wrap items-baseline justify-between gap-x-4 border-b border-mist py-3">
                  <span className="text-base text-sage">{dayName(s.day)}</span>
                  {/* Two items, so right to left the change stays beside the amount; at large text they take a line each. */}
                  <span className="ms-auto flex flex-wrap items-baseline justify-end gap-x-3">
                    {s.by !== null ? (
                      <span className="whitespace-nowrap text-sm text-sage nums">{plainMoney(s.by, currency, intl, { signed: true })}</span>
                    ) : null}
                    <Money amount={s.value} currency={currency} locale={intl} className="whitespace-nowrap font-serif text-lg font-medium text-ink" />
                  </span>
                  {s.moves.length ? (
                    // What moved the whole that day, as the register's sub-entries.
                    <ul className="mt-2 w-full space-y-1 border-s-2 border-mist ps-3">
                      {(fold ? s.moves.slice(0, SHOWN) : s.moves).map((m, k) => (
                        <li key={k} className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
                          {/* The name as typed, in its own direction; the word after it keeps its dot. */}
                          <span className="min-w-0 break-words text-ink">
                            <bdi>{m.label}</bdi>
                            {m.kind === "changed" ? null : (
                              <>
                                {" "}
                                <span className="inline-block text-sage">· {labels[m.kind]}</span>
                              </>
                            )}
                          </span>
                          <span className="ms-auto whitespace-nowrap text-sage nums">{plainMoney(m.by, currency, intl, { signed: true })}</span>
                        </li>
                      ))}
                      {fold ? (
                        <li className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm text-sage">
                          <span className="min-w-0">{plural(labels.more, rest.length, intl)}</span>
                          <span className="ms-auto whitespace-nowrap nums">
                            {plainMoney(rest.reduce((t, m) => t + m.by, 0), currency, intl, { signed: true })}
                          </span>
                        </li>
                      ) : null}
                    </ul>
                  ) : null}
                </li>
              );
            })}
        </ol>
      </details>
    </section>
  );
}
