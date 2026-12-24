"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { sendJson } from "@/lib/client-fetch";
import { useAppText } from "@/components/AppText";

/** Delete a kept year, after asking. */
export default function DeleteSnapshotButton({ id }: { id: string }) {
  const router = useRouter();
  const { t } = useAppText();
  const k = t.copy;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    if (!window.confirm(k.deleteConfirm)) return;
    setBusy(true);
    setError(null);
    const res = await sendJson(`/api/snapshots/${id}`, "DELETE", undefined, k.couldNotDelete);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    router.push("/year");
    router.refresh();
  }

  // Quiet, at the end of the page: a word in the danger colour, not a button
  // that competes with printing. The browser asks before anything is deleted.
  return (
    <>
      <button
        type="button"
        className="inline-flex min-h-[44px] items-center text-label font-semibold text-danger underline decoration-danger/40 decoration-1 underline-offset-[0.25em] hover:decoration-danger disabled:opacity-60"
        onClick={remove}
        disabled={busy}
      >
        {busy ? k.deleting : k.delete}
      </button>
      {error && (
        <p className="basis-full text-base text-danger" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
