"use client";

import { useAppText } from "@/components/AppText";
import NumberBox from "@/components/NumberBox";

/**
 * An amount of money to type (or say, where the browser listens): the
 * person's own figure, so it is set large, in the figures' face. Typed as the
 * account's language writes numbers (see NumberBox).
 */
export default function AmountField({
  id,
  label,
  value,
  onChange,
  required = true,
  autoFocus = false,
  describedBy,
  name,
  placeholder,
}: {
  id: string;
  label: React.ReactNode;
  /** A plain number ("1500", "400.5"), or "" while there is none. */
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  autoFocus?: boolean;
  /** A line under the field that explains it. */
  describedBy?: string;
  name?: string;
  /** "0.00" as the language writes it, unless given. */
  placeholder?: string;
}) {
  const { intl } = useAppText();
  return (
    <div>
      <label id={`${id}-label`} className="label mb-1.5" htmlFor={id}>
        {label}
      </label>
      <NumberBox
        id={id}
        name={name}
        speak
        className="min-h-[64px] font-serif text-[1.75rem] font-medium leading-tight"
        placeholder={placeholder ?? new Intl.NumberFormat(intl, { minimumFractionDigits: 2 }).format(0)}
        value={value}
        onChange={onChange}
        describedBy={describedBy}
        autoFocus={autoFocus}
        required={required}
      />
    </div>
  );
}
