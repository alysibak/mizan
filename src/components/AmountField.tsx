"use client";

import { SpeakButton, SpeakStatus, useSpokenAmount } from "@/components/SpeakAmount";

/**
 * An amount of money to type (or say, where the browser listens): the
 * person's own figure, so it is set large, in the figures' face. Amounts are
 * typed with a dot.
 */
export default function AmountField({
  id,
  label,
  value,
  onChange,
  min = "0",
  step = "0.01",
  required = true,
  autoFocus = false,
  describedBy,
  name,
  placeholder = "0.00",
}: {
  id: string;
  label: React.ReactNode;
  value: string;
  onChange: (value: string) => void;
  min?: string;
  step?: string;
  required?: boolean;
  autoFocus?: boolean;
  /** A line under the field that explains it. */
  describedBy?: string;
  name?: string;
  placeholder?: string;
}) {
  const voice = useSpokenAmount(".", onChange);
  const described = [describedBy, voice.message ? `${id}-heard` : null].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label id={`${id}-label`} className="label mb-1.5" htmlFor={id}>
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={name}
          type="number"
          inputMode="decimal"
          step={step}
          min={min}
          className={"field nums min-h-[64px] font-serif text-[1.75rem] font-medium leading-tight" + (voice.supported ? " pe-12" : "")}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-describedby={described}
          autoFocus={autoFocus}
          required={required}
        />
        <SpeakButton voice={voice} labelId={`${id}-label`} />
      </div>
      <SpeakStatus voice={voice} id={`${id}-heard`} />
    </div>
  );
}
