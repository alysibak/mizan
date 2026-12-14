"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-fetch";
import { useAppText } from "@/components/AppText";
import { IconCheckCircle } from "@/components/icons";

/** One tap confirms the address; signed in, Settings then says so. */
export default function ConfirmEmailButton({ token, signedIn }: { token: string; signedIn: boolean }) {
  const router = useRouter();
  const { t } = useAppText();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function confirm() {
    setError(null);
    setBusy(true);
    const res = await sendJson("/api/auth/verify-email", "POST", { token }, t.confirmEmail.couldNot);
    if (!res.ok) {
      setError(res.error);
      setBusy(false);
      return;
    }
    if (signedIn) {
      router.replace("/settings?email=confirmed#email");
      router.refresh();
      return;
    }
    setDone(true);
  }

  if (done) {
    return (
      <>
        <p className="mt-4 flex items-center gap-2 text-lg text-pine" role="status">
          <IconCheckCircle className="h-6 w-6 shrink-0" />
          {t.confirmEmail.done}
        </p>
        <p className="mt-6">
          <Link href="/login" className="btn-primary">
            {t.login.signIn}
          </Link>
        </p>
      </>
    );
  }

  return (
    <>
      <p className="mt-2 text-base text-sage">{t.confirmEmail.lead}</p>
      <button
        type="button"
        onClick={confirm}
        disabled={busy}
        className="btn-primary mt-8 w-full py-3 text-base"
      >
        {busy ? t.common.saving : t.confirmEmail.button}
      </button>
      {error ? (
        <p role="alert" className="mt-3 text-sm text-clay">
          {error}
        </p>
      ) : null}
    </>
  );
}
