"use client";

import { useState, type InputHTMLAttributes } from "react";
import { useAppText } from "@/components/AppText";

/**
 * A password box with "Show" inside it. On a phone, a password typed unseen
 * is where many people slip, and they find out only when it no longer opens
 * their account. The button says what it will do, in words and to a screen
 * reader alike.
 */
export default function PasswordField({
  className = "field",
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const [shown, setShown] = useState(false);
  const { t } = useAppText();
  return (
    <div className="relative">
      <input {...props} type={shown ? "text" : "password"} className={`${className} pe-20`} />
      <button
        type="button"
        aria-label={shown ? t.password.hideLabel : t.password.showLabel}
        aria-controls={props.id}
        onClick={() => setShown((s) => !s)}
        className="absolute inset-y-0 end-0 flex min-w-[4.5rem] items-center justify-center rounded-e-control px-3 text-label font-semibold text-pine hover:text-ink"
      >
        {shown ? t.password.hide : t.password.show}
      </button>
    </div>
  );
}
