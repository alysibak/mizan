"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-fetch";
import { countStep, track } from "@/lib/analytics";
import PasswordField from "@/components/PasswordField";
import { useAppText, withParts } from "@/components/AppText";
import { QUIET_LINK } from "@/components/quiet-link";

/**
 * `afterGoogle`: the form sits under "Continue with Google", folded, so the
 * one-tap way is the obvious one; the page then shows "Sign in" itself.
 */
export default function RegisterForm({ afterGoogle = false }: { afterGoogle?: boolean }) {
  const router = useRouter();
  const { t } = useAppText();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const form = new FormData(e.currentTarget);
    const res = await sendJson(
      "/api/auth/register",
      "POST",
      {
        name: form.get("name"),
        email: form.get("email"),
        password: form.get("password"),
      },
      t.register.failed,
    );
    if (res.ok) {
      track("Signup");
      countStep("signup");
      router.push("/begin");
      router.refresh();
    } else {
      setError(res.error);
      setBusy(false);
    }
  }

  return (
    <>
      <form onSubmit={onSubmit} className={(afterGoogle ? "mt-4 " : "mt-8 ") + "space-y-5"}>
        <div>
          <label className="label mb-1.5" htmlFor="name">
            {t.register.name}
          </label>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            maxLength={80}
            required
            className="field"
          />
        </div>
        <div>
          <label className="label mb-1.5" htmlFor="email">
            {t.register.email}
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            className="field"
          />
        </div>
        <div>
          <label className="label mb-1.5" htmlFor="password">
            {t.register.password}
          </label>
          <PasswordField
            id="password"
            name="password"
            autoComplete="new-password"
            required
            minLength={8}
            maxLength={72}
            className="field"
          />
          <p className="mt-1.5 text-sm text-sage">{t.register.atLeast}</p>
        </div>

        {error && (
          <p className="text-base text-danger" role="alert">
            {error}
          </p>
        )}

        <button type="submit" disabled={busy} className="btn-primary w-full">
          {busy ? t.register.making : t.register.make}
        </button>
        <p className="text-sm leading-relaxed text-sage">
          {withParts(t.register.agree, {
            terms: (
              <Link href="/terms" className={TEXT_LINK}>
                {t.register.terms}
              </Link>
            ),
            privacy: (
              <Link href="/privacy" className={TEXT_LINK}>
                {t.register.privacyPolicy}
              </Link>
            ),
          })}
        </p>
      </form>

      {afterGoogle ? null : (
        <p className="mt-8 text-base text-sage">
          {t.register.already}{" "}
          <Link href="/login" className={QUIET_LINK}>
            {t.register.signIn}
          </Link>
        </p>
      )}
    </>
  );
}

/** A link inside a sentence: underlined, in the sentence's own size. */
const TEXT_LINK = "text-pine underline decoration-pine/40 decoration-1 underline-offset-[0.2em] hover:decoration-pine";
