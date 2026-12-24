"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ANSWER_ICONS } from "@/components/public/answerIcons";
import { IconTick } from "@/components/icons";
import { LOCALE_INFO, fmt, localePath, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages/en";

export type QuizWords = Messages["quizPage"]["game"];

export interface QuizRound {
  key: string;
  /** "Do I pay zakat on…" or "Can I give zakat to…", above the picture's name. */
  prompt: string;
  /** The question asked again with the score: "Do I pay zakat on {label}?". */
  missed: string;
  label: string;
  /** Whether "Yes" is the right answer. */
  yes: boolean;
  verdict: string;
  answer: string;
  /** Where the full answer is. */
  href: string;
}

/** The praise for a score, from the best. */
const PRAISE: { from: number; key: keyof QuizWords["praise"] }[] = [
  { from: 10, key: "all" },
  { from: 8, key: "most" },
  { from: 5, key: "half" },
  { from: 0, key: "start" },
];

/**
 * Whether the answer already opens with its verdict's yes or no ("Yes, if
 * they are in need." under "Yes, if they are in need"), so it need not be
 * said twice. The verdict's own wording can differ a little ("if he is" and
 * "if they are"), so only its first word is compared.
 */
function opensWithVerdict(answer: string, verdict: string): boolean {
  const lead = verdict.split(/[,،:]/)[0].trim();
  return lead !== "" && answer.startsWith(lead) && /^([\s.,،۔:;!?]|$)/.test(answer.slice(lead.length));
}

/**
 * Ten picture questions, one at a time: tap Yes or No, see at once whether
 * it was right and why, and a score at the end. The questions and answers
 * are the ones on "Do I pay zakat on…?" and "Can I give zakat to…?", in the
 * page's language.
 */
export default function QuizGame({ locale, rounds, words: w }: { locale: Locale; rounds: QuizRound[]; words: QuizWords }) {
  const [at, setAt] = useState(0);
  const [picks, setPicks] = useState<boolean[]>([]);
  const next = useRef<HTMLButtonElement>(null);
  const done = at >= rounds.length;
  const round = rounds[Math.min(at, rounds.length - 1)];
  const picked = picks.length > at ? picks[at] : null;
  const score = picks.filter((p, i) => p === rounds[i].yes).length;
  const intl = LOCALE_INFO[locale].intl;

  // Keyboard and screen-reader users land on "Next" once they have answered.
  useEffect(() => {
    if (picked !== null) next.current?.focus();
  }, [picked]);

  if (done) {
    const praise = w.praise[PRAISE.find((p) => score >= p.from)!.key];
    const missed = rounds.filter((r, i) => picks[i] !== r.yes);
    // The name's first letter is made small where it comes after other words.
    const askAgain = (r: QuizRound) =>
      fmt(r.missed, {
        label: r.missed.startsWith("{label}") ? r.label : r.label.charAt(0).toLocaleLowerCase(intl) + r.label.slice(1),
      });
    return (
      <section className="card space-y-5 px-gutter py-5 sm:p-8" aria-labelledby="quiz-score">
        <div>
          <p className="eyebrow">{w.yourScore}</p>
          <h2 id="quiz-score" className="mt-1 font-serif text-[3.5rem] font-medium leading-none text-ink nums">
            {fmt(w.score, { score, total: rounds.length })}
          </h2>
        </div>
        {/* Each answer as a mark: pine when right, an open brass ring when not. */}
        <p className="flex gap-1.5" aria-hidden>
          {rounds.map((r, i) => (
            <span
              key={r.key}
              className={"h-2.5 flex-1 rounded-full " + (picks[i] === r.yes ? "bg-pine" : "border-[1.5px] border-brass")}
            />
          ))}
        </p>
        <p className="text-lg text-ink">{praise}</p>
        {missed.length ? (
          <ul className="divide-y divide-mist border-y border-mist">
            {missed.map((r) => (
              <li key={r.key} className="py-3">
                <span className="block text-base text-sage">{askAgain(r)}</span>
                <Link
                  href={r.href}
                  className="mt-0.5 inline-flex min-h-[44px] items-center text-label font-semibold text-pine underline decoration-pine/40 underline-offset-4 hover:decoration-pine"
                >
                  {fmt(w.readWhy, { verdict: r.verdict })}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            className="btn-primary px-6"
            onClick={() => {
              setPicks([]);
              setAt(0);
            }}
          >
            {w.again}
          </button>
          <Link href={localePath(locale, "/guide")} className="btn-ghost px-5">
            {w.workOut}
          </Link>
        </div>
      </section>
    );
  }

  const Icon = ANSWER_ICONS[round.key];
  const right = picked !== null && picked === round.yes;
  return (
    <section className="card px-gutter py-5 sm:p-8" aria-labelledby="quiz-question">
      <ol className="flex gap-1" aria-label={fmt(w.question, { n: at + 1, total: rounds.length })}>
        {rounds.map((r, i) => (
          <li
            key={r.key}
            className={
              "h-1.5 flex-1 rounded-full " +
              (i < at ? (picks[i] === r.yes ? "bg-pine" : "bg-brass") : i === at ? "bg-ink" : "bg-mist")
            }
          />
        ))}
      </ol>
      <div className="mt-7">
        {Icon ? <Icon className="h-14 w-14 text-pine" /> : null}
        <p className="mt-4 text-base text-sage">{round.prompt}</p>
        <h2 id="quiz-question" className="mt-1 font-serif text-h1 text-ink sm:text-h1-lg">
          {round.label}
        </h2>
      </div>
      <div className="mt-6 grid max-w-md grid-cols-2 gap-3">
        {[true, false].map((value) => {
          const chosen = picked === value;
          const correct = picked !== null && value === round.yes;
          return (
            <button
              key={String(value)}
              type="button"
              disabled={picked !== null}
              aria-pressed={chosen}
              onClick={() => setPicks((p) => [...p.slice(0, at), value])}
              className={
                "min-h-[64px] rounded-control border-[1.5px] text-xl font-semibold transition-colors " +
                (picked === null
                  ? "border-edge bg-surface text-ink hover:border-pine"
                  : correct
                    ? "border-pine bg-pine/[0.07] text-pine shadow-[inset_0_0_0_1px_rgb(var(--c-pine))]"
                    : chosen
                      ? "border-brass bg-surface text-brassDeep"
                      : "border-mist bg-surface text-sage")
              }
            >
              {value ? w.yes : w.no}
            </button>
          );
        })}
      </div>
      <div aria-live="polite">
        {picked !== null ? (
          <div className="mt-6 max-w-xl border-t border-mist pt-5">
            <p className={"flex items-center gap-2 text-lg font-semibold " + (right ? "text-gain" : "text-brassDeep")}>
              {right ? <IconTick className="h-5 w-5" /> : null}
              {right ? w.right : w.notQuite}
            </p>
            {opensWithVerdict(round.answer, round.verdict) ? null : <p className="mt-2 text-base font-semibold text-ink">{round.verdict}</p>}
            <p className="mt-1 text-base leading-relaxed text-sage">{round.answer}</p>
            <button ref={next} type="button" className="btn-primary mt-5 px-6" onClick={() => setAt((a) => a + 1)}>
              {at + 1 < rounds.length ? w.next : w.seeScore}
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
