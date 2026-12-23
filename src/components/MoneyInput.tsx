"use client";

import { SpeakButton, SpeakStatus, useSpokenAmount } from "@/components/SpeakAmount";
import { decimalMarkFor, parseAmount, type CalcDraft } from "@/lib/calculator";
import { amountInWords } from "@/lib/number-words";

export function MoneyInput({
  id,
  label,
  currency,
  value,
  onChange,
  intl,
  decimal,
  currencyButton,
  big = false,
}: {
  id: string;
  label: string;
  currency: string;
  value: string;
  onChange: (v: string) => void;
  /** The page's number format; with it, a large amount is also said in words. */
  intl?: string;
  /** The decimal mark the amount was typed with, if not the page's own. */
  decimal?: CalcDraft["decimal"];
  /** Makes the currency in the box a button that changes it. */
  currencyButton?: { label: string; open: boolean; onClick: () => void };
  /**
   * One large box, the whole of a question about an amount: the question
   * above it names it, so its label is only for screen readers.
   */
  big?: boolean;
}) {
  const mark = decimal ?? decimalMarkFor(intl);
  const words = intl ? amountInWords(parseAmount(value, mark), intl, currency) : null;
  // Where the browser can listen, a microphone: say the amount instead.
  const voice = useSpokenAmount(mark, onChange);
  const describedBy = [words ? `${id}-words` : null, voice.message ? `${id}-heard` : null].filter(Boolean).join(" ");
  return (
    <div>
      <label id={`${id}-label`} className={big ? "sr-only" : "label mb-1.5"} htmlFor={id}>
        {label}
      </label>
      <div className="relative">
        {currencyButton ? (
          <button
            type="button"
            className="absolute inset-y-0 start-0 z-10 flex items-center gap-1 border-e border-mist px-3 text-sm font-medium text-pine"
            aria-label={`${currencyButton.label}: ${currency}`}
            aria-expanded={currencyButton.open}
            onClick={currencyButton.onClick}
          >
            {currency}
            <span aria-hidden>▾</span>
          </button>
        ) : (
          <span
            className={
              "pointer-events-none absolute inset-y-0 flex items-center text-sage " +
              (big ? "start-5 text-lg font-medium" : "start-3 text-sm")
            }
          >
            {currency}
          </span>
        )}
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0"
          className={
            "field nums " +
            // The big box sets the amount in Newsreader, as large as the
            // figures it adds up to.
            (big
              ? "h-[5rem] ps-[5.25rem] font-serif text-[2.5rem] font-medium leading-none"
              : currencyButton
                ? "ps-[5.25rem]"
                : "ps-12") +
            // Room at the end for the microphone, where there is one.
            (voice.supported ? " pe-12" : "")
          }
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-describedby={describedBy || undefined}
        />
        <SpeakButton voice={voice} labelId={`${id}-label`} />
      </div>
      <AmountWords id={`${id}-words`} words={words} big={big} />
      <SpeakStatus voice={voice} id={`${id}-heard`} />
    </div>
  );
}

/** "= 25 lakh" under a money box, to catch a slipped zero. */
export function AmountWords({ id, words, big = false }: { id: string; words: string | null; big?: boolean }) {
  if (!words) return null;
  return (
    <p id={id} className={(big ? "mt-2.5 text-base" : "mt-1.5 text-sm") + " text-pine nums"}>
      {words.startsWith("≈") ? words : `= ${words}`}
    </p>
  );
}
