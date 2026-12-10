"use client";

import Link from "next/link";
import { useAppText } from "@/components/AppText";

/** Persistent reminder on reckoning screens — estimate, not a fatwa. */
export default function EstimateBanner() {
  const { t } = useAppText();
  return (
    <aside
      className="border border-brass/30 bg-brass/5 px-4 py-3 text-xs leading-relaxed text-sage print:border-mist"
      role="note"
    >
      {t.estimate.text}{" "}
      <Link href="/method" className="text-pine hover:underline">
        {t.estimate.how}
      </Link>
    </aside>
  );
}
