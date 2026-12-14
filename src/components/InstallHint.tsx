"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { setStoredValue, useHydrated, useStoredValue } from "@/lib/client-store";
import { isStandalone, thisDevice } from "@/lib/device";
import { getInstallPrompt, promptInstall, subscribeInstallPrompt } from "@/lib/install-prompt";
import { localePath, type Locale } from "@/i18n/config";
import { useAppText, withParts } from "@/components/AppText";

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

/** The hint's words, for a public page, which has no account words to draw on. */
export interface InstallWords {
  title: string;
  install: string;
  ios: string;
  browser: string;
  share: string;
  addHome: string;
  installWord: string;
  showMe: string;
  dismiss: string;
}

/**
 * "On your home screen": the browser's own install button where there is
 * one, and the steps for Safari and the rest where there is not. In the
 * account's words, or in those a public page gives.
 */
export default function InstallHint({
  pitch,
  className = "",
  words,
  locale: pageLocale,
}: {
  pitch: string;
  className?: string;
  words?: InstallWords;
  locale?: Locale;
}) {
  const hint = useInstallHint();
  const app = useAppText();
  const locale = pageLocale ?? app.locale;
  const t = words ?? { ...app.t.install, dismiss: app.t.common.dismiss };
  if (!hint.show) return null;
  const button = (name: string) => <span className="text-ink">{name}</span>;
  return (
    <section className={"border border-dashed border-mist px-5 py-4 print:hidden " + className} aria-labelledby="install-title">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="install-title" className="eyebrow">
            {t.title}
          </h2>
          <p className="mt-1 text-sm text-sage">{pitch}</p>
          {hint.event ? (
            <button type="button" className="btn-primary mt-3" onClick={() => void hint.install()}>
              {t.install}
            </button>
          ) : hint.ios ? (
            <p className="mt-2 text-sm text-sage">
              {withParts(t.ios, { share: button(t.share), add: button(t.addHome) })}
            </p>
          ) : (
            <p className="mt-2 text-sm text-sage">
              {withParts(t.browser, { install: button(t.installWord), add: button(t.addHome) })}
            </p>
          )}
          {hint.event ? null : (
            <Link
              href={localePath(locale, "/phone")}
              className="mt-1 inline-flex min-h-[44px] items-center text-sm font-medium text-pine hover:underline"
            >
              {t.showMe}
            </Link>
          )}
        </div>
        <button type="button" className="shrink-0 text-xs text-sage hover:text-ink" onClick={hint.dismiss}>
          {t.dismiss}
        </button>
      </div>
    </section>
  );
}
