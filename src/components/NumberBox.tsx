"use client";

import { useState } from "react";
import { useAppText } from "@/components/AppText";
import { SpeakButton, SpeakStatus, useSpokenAmount } from "@/components/SpeakAmount";
import { decimalMarkFor, plainNumber, readerMark, typedNumber } from "@/lib/calculator";
import { useHydrated } from "@/lib/client-store";

/**
 * A number box in the account, typed the way its reader writes numbers:
 * "1,500" on an English page, "500.000" on an Indonesian one, "400,50" on a
 * French one. The form holds a plain number ("1500", "500000", "400.5"), or
 * "" while there is none in the box.
 *
 * Not type="number": that goes by the browser's language, not the page's, so
 * "500.000" on an Indonesian page in an English browser was saved as 500.
 */
export default function NumberBox({
  id,
  value,
  onChange,
  speak = false,
  className = "",
  placeholder,
  required,
  list,
  name,
  autoFocus,
  describedBy,
}: {
  /** With `speak`, the label needs the id `${id}-label`. */
  id: string;
  value: string;
  onChange: (value: string) => void;
  /** A microphone in the box, where the browser can listen: say the amount instead. */
  speak?: boolean;
  className?: string;
  placeholder?: string;
  required?: boolean;
  /** The id of a datalist with figures to pick from. */
  list?: string;
  name?: string;
  autoFocus?: boolean;
  /** The id of what explains the box. */
  describedBy?: string;
}) {
  const { intl } = useAppText();
  // The browser's own mark is not known to the server, which draws the box first.
  const mark = useHydrated() ? readerMark(intl) : decimalMarkFor(intl);
  // Shown as it was typed for as long as it says the number the form holds;
  // a figure from elsewhere, such as a looked-up price, is written out.
  const [typed, setTyped] = useState("");
  const shown = plainNumber(typed, mark) === value ? typed : value && typedNumber(Number(value), mark);

  function take(text: string) {
    // Letters and currency signs do not go in, as in the browser's own number box.
    const figure = text.replace(/\p{L}[.,]?|[^\p{Nd}.,٫٬\s'’-]/gu, "").trimStart();
    setTyped(figure);
    onChange(plainNumber(figure, mark));
  }

  const voice = useSpokenAmount(mark, take);
  const listens = speak && voice.supported;
  const described = [describedBy, listens && voice.message ? `${id}-heard` : null].filter(Boolean).join(" ");
  const box = (
    <input
      id={id}
      name={name}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      className={`field nums ${className}${listens ? " pe-12" : ""}`}
      placeholder={placeholder}
      list={list}
      value={shown}
      onChange={(e) => take(e.target.value)}
      aria-describedby={described || undefined}
      autoFocus={autoFocus}
      required={required}
    />
  );
  if (!speak) return box;
  return (
    <>
      <div className="relative">
        {box}
        <SpeakButton voice={voice} labelId={`${id}-label`} />
      </div>
      <SpeakStatus voice={voice} id={`${id}-heard`} />
    </>
  );
}
