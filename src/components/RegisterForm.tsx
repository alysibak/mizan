"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-fetch";
import { countStep, track } from "@/lib/analytics";
import PasswordField from "@/components/PasswordField";

/**
 * `afterGoogle`: the form sits under "Continue with Google", folded, so the
 * one-tap way is the obvious one; the page then shows "Sign in" itself.
 */
export default function RegisterForm({ afterGoogle = false }: { afterGoogle?: boolean }) {
  const router = useRouter();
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
      "Could not create your account",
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
      <form onSubmit={onSubmit} className={(afterGoogle ? "mt-4 " : "mt-8 ") + "space-y-4"}>
        <div>
          <label className="label mb-1.5" htmlFor="name">
            Name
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
            Email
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
            Password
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
          <p className="mt-1.5 text-xs text-sage">At least 8 characters.</p>
        </div>

        {error && (
          <p className="rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}

        <button type="submit" disabled={busy} className="btn-primary w-full py-2.5">
          {busy ? "Making it…" : "Make my account"}
        </button>
        <p className="text-xs leading-relaxed text-sage">
          By creating an account you agree to the{" "}
          <Link href="/terms" className="text-pine underline-offset-2 hover:underline">
            terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="text-pine underline-offset-2 hover:underline">
            privacy policy
          </Link>
          .
        </p>
      </form>

      {afterGoogle ? null : (
        <p className="mt-6 text-sm text-sage">
          Already have an account?{" "}
          <Link href="/login" className="text-pine underline-offset-2 hover:underline">
            Sign in
          </Link>
        </p>
      )}
    </>
  );
}
