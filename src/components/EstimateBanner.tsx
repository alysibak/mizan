"use client";

import Link from "next/link";
import { useAppText } from "@/components/AppText";

/**
 * The standing reminder on reckoning screens, that this is arithmetic and not
 * a fatwa: one quiet line, never a box.
 */
export default function EstimateBanner() {
  const { t } = useAppText();
  return (
    <p className="text-sm text-sage print:text-ink" role="note">
      {t.estimate.text}{" "}
      <Link href="/method" className="font-semibold text-pine hover:text-ink">
        {t.estimate.how}
      </Link>
    </p>
  );
}
