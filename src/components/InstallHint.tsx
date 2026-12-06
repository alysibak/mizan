"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { setStoredValue, useHydrated, useStoredValue } from "@/lib/client-store";
import { isStandalone, thisDevice } from "@/lib/device";
import { getInstallPrompt, promptInstall, subscribeInstallPrompt } from "@/lib/install-prompt";

const INSTALL_KEY = "mizan-install-dismissed";

/** Whether to offer "add to home screen": not once installed, opened from it, or dismissed. */
export function useInstallHint() {
  const hydrated = useHydrated();
  const dismissed = useStoredValue(INSTALL_KEY) === "1";
  const event = useSyncExternalStore(subscribeInstallPrompt, getInstallPrompt, () => null);
  const [installedNow, setInstalledNow] = useState(false);
  // Browser-only facts: read after hydration so server and client agree.
  return {
    show: hydrated && !dismissed && !installedNow && !isStandalone(),
    ios: hydrated && thisDevice().platform === "iphone",
    event,
    async install() {
      if (await promptInstall()) setInstalledNow(true);
    },
    dismiss() {
      setStoredValue(INSTALL_KEY, "1");
    },
  };
}

/**
 * "On your home screen": the browser's own install button where there is
 * one, and the steps for Safari and the rest where there is not.
 */
export default function InstallHint({ pitch, className = "" }: { pitch: string; className?: string }) {
  const hint = useInstallHint();
  if (!hint.show) return null;
  return (
    <section className={"border border-dashed border-mist px-5 py-4 print:hidden " + className} aria-labelledby="install-title">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="install-title" className="eyebrow">
            On your home screen
          </h2>
          <p className="mt-1 text-sm text-sage">{pitch}</p>
          {hint.event ? (
            <button type="button" className="btn-primary mt-3" onClick={() => void hint.install()}>
              Install Mizan
            </button>
          ) : hint.ios ? (
            <p className="mt-2 text-sm text-sage">
              In Safari, tap <span className="text-ink">Share</span>, then{" "}
              <span className="text-ink">Add to Home Screen</span>.
            </p>
          ) : (
            <p className="mt-2 text-sm text-sage">
              In your browser menu, choose <span className="text-ink">Install</span> or{" "}
              <span className="text-ink">Add to Home Screen</span>.
            </p>
          )}
          {hint.event ? null : (
            <Link href="/phone" className="mt-1 inline-flex min-h-[44px] items-center text-sm font-medium text-pine hover:underline">
              Show me how, with pictures →
            </Link>
          )}
        </div>
        <button type="button" className="shrink-0 text-xs text-sage hover:text-ink" onClick={hint.dismiss}>
          Dismiss
        </button>
      </div>
    </section>
  );
}
