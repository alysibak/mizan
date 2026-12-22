"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-fetch";
import { useAppText } from "@/components/AppText";

/**
 * Shown on every page while signed into the shared, read-only demo: one
 * quiet line above the page, with the way to an account of one's own. On a
 * phone it keeps to the essentials; trying to save says the rest.
 */
export default function DemoBanner() {
  const router = useRouter();
  const { t } = useAppText();
  const [busy, setBusy] = useState(false);

  // Signed-in visitors are sent away from /register, so leave the demo first.
  async function startOwn() {
    setBusy(true);
    await sendJson("/api/auth/logout", "POST");
    router.push("/register");
    router.refresh();
  }

  return (
    <div
      role="note"
      className="-mt-1 mb-5 flex flex-wrap items-center justify-between gap-x-4 border-b border-mist pb-1 text-sm print:hidden"
    >
      <p className="min-w-0 py-1 text-sage">
        <span className="font-semibold text-ink">{t.demo.exploring}</span>
        <span className="hidden sm:inline"> {t.demo.lookAround}</span>
      </p>
      <button
        type="button"
        onClick={() => void startOwn()}
        disabled={busy}
        className="inline-flex min-h-[44px] items-center font-semibold text-pine underline decoration-1 underline-offset-[0.18em] transition-colors hover:text-ink disabled:opacity-60"
      >
        {busy ? t.common.oneMoment : t.demo.makeOwn}
      </button>
    </div>
  );
}
