"use client";

import Link from "next/link";
import { BackChevron } from "@/components/BackLink";
import { useEffect, useState } from "react";
import { useHydrated } from "@/lib/client-store";

/** Back to the kit, and full screen where the browser allows it. Out of sight once full screen. */
export default function SlideControls() {
  const hydrated = useHydrated();
  const [full, setFull] = useState(false);
  useEffect(() => {
    const update = () => setFull(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", update);
    return () => document.removeEventListener("fullscreenchange", update);
  }, []);
  if (full) return null;
  // iPhones cannot put a page full screen; the slide already fills the width.
  const canFill = hydrated && document.fullscreenEnabled;
  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm text-white/80 print:hidden">
      <Link href="/mosque-kit" className="-ms-1 inline-flex min-h-[44px] items-center gap-1 pe-2 font-semibold hover:text-white">
        <BackChevron />
        Back to the mosque kit
      </Link>
      {canFill ? (
        <div className="flex items-center gap-4">
          <span className="hidden sm:inline">To leave full screen, press Esc.</span>
          <button
            type="button"
            className="btn bg-white px-5 text-black hover:bg-white/90"
            onClick={() => {
              document.documentElement.requestFullscreen().catch(() => {
                /* refused: the slide still fills the window */
              });
            }}
          >
            Full screen
          </button>
        </div>
      ) : null}
    </div>
  );
}
