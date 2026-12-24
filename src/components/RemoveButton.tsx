"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-fetch";

/**
 * Removing a line for good, at the end of its own page and away from Save:
 * asked first, then back to the place it belonged to.
 */
export default function RemoveButton({
  url,
  question,
  label,
  failed,
  then,
}: {
  /** The line's own address in the API. */
  url: string;
  question: string;
  label: string;
  failed: string;
  /** Where to go once it is gone. */
  then: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    if (!window.confirm(question)) return;
    setBusy(true);
    setError(null);
    const res = await sendJson(url, "DELETE", undefined, failed);
    if (!res.ok) {
      setBusy(false);
      setError(res.error);
      return;
    }
    router.push(then);
  }

  return (
    <div>
      <button type="button" className="btn-danger" onClick={() => void remove()} disabled={busy}>
        {label}
      </button>
      {error ? (
        <p className="mt-2 text-base text-danger" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
