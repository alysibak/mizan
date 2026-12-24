"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-fetch";
import { useAppText } from "@/components/AppText";
import DoneNote from "@/components/DoneNote";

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
        <DoneNote className="mt-4 text-label font-semibold">{t.confirmEmail.done}</DoneNote>
        <Link href="/login" className="btn-primary mt-8 w-full">
          {t.login.signIn}
        </Link>
      </>
    );
  }

  return (
    <>
      <p className="mt-2 text-base text-sage">{t.confirmEmail.lead}</p>
      {error ? (
        <p role="alert" className="mt-6 text-base text-danger">
          {error}
        </p>
      ) : null}
      <button type="button" onClick={confirm} disabled={busy} className="btn-primary mt-8 w-full">
        {busy ? t.common.saving : t.confirmEmail.button}
      </button>
    </>
  );
}
