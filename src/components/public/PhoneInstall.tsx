"use client";

import Link from "next/link";
import { useLayoutEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { IconAddPhone, IconArrow, IconCheckCircle, IconSpeech } from "@/components/icons";
import { HomeScreenPicture } from "@/components/public/PhonePictures";
import { track } from "@/lib/analytics";
import { useHydrated } from "@/lib/client-store";
import { GUIDES, isGuide, isStandalone, markBrowser, thisBrowser, thisDevice, type Guide } from "@/lib/device";
import { getInstallPrompt, promptInstall, subscribeInstallPrompt } from "@/lib/install-prompt";
import type { Messages } from "@/i18n/messages/en";

const GUIDE_ATTRIBUTE = "data-phone-guide";

/** The guide <html> names: the visitor's browser, or the one they picked. */
function readGuide(): Guide | null {
  const value = document.documentElement.getAttribute(GUIDE_ATTRIBUTE);
  return isGuide(value) ? value : null;
}

function subscribeGuide(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: [GUIDE_ATTRIBUTE] });
  return () => observer.disconnect();
}

// Hidden or shown by what lib/device's BROWSER_SCRIPT found, from the first paint.
const ON_COMPUTER = "hidden [html[data-phone-device=computer]_&]:flex";
const NOT_ON_COMPUTER = "[html[data-phone-device=computer]_&]:hidden";
const IN_APP =
  "border-mist text-sage [html[data-phone-inapp]_&]:border-warn [html[data-phone-inapp]_&]:bg-warn/10 [html[data-phone-inapp]_&]:text-ink";

/**
 * Adding Mizan to the home screen, for someone who has never done it: one
 * button where the browser offers one (Chrome), and otherwise the steps for
 * the visitor's own browser (`children`, drawn by PhoneGuides), with a row of
 * browser names to pick another. On a computer, a code that opens this page
 * on the phone instead.
 */
export default function PhoneInstall({
  m,
  guideHref,
  qr,
  pageUrl,
  shown,
  children,
}: {
  m: Messages["phone"];
  guideHref: string;
  /** A code for this page, drawn on the server. */
  qr: string;
  pageUrl: string;
  /** The address to read out, without https://. */
  shown: string;
  /** Each browser's steps. */
  children: ReactNode;
}) {
  const hydrated = useHydrated();
  // Browser-only facts, read after hydration so server and client agree.
  const standalone = hydrated && isStandalone();
  const android = hydrated && thisDevice().platform === "android";
  const event = useSyncExternalStore(subscribeInstallPrompt, getInstallPrompt, () => null);
  const guide = useSyncExternalStore(subscribeGuide, readGuide, () => null);
  const [installedNow, setInstalledNow] = useState(false);
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(`${m.shareText} ${pageUrl}`)}`;

  // Arriving from another page of the site, the script in PhoneView has not
  // run: name the browser before this first paint instead.
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (!root.hasAttribute(GUIDE_ATTRIBUTE)) markBrowser(root, thisBrowser());
  }, []);

  async function install() {
    if (await promptInstall()) {
      setInstalledNow(true);
      track("Install", { via: "phone page" });
    }
  }

  const shareLink = (
    <a
      href={whatsapp}
      target="_blank"
      rel="noopener noreferrer"
      className="btn-ghost mt-4"
      onClick={() => track("Share", { via: "whatsapp" })}
    >
      <IconSpeech className="h-5 w-5" />
      {m.shareWhatsApp}
    </a>
  );

  const code = (size: string) => (
    <div
      className={size + " shrink-0 bg-white p-2.5 [&>svg]:h-full [&>svg]:w-full"}
      role="img"
      aria-label={`${pageUrl}`}
      dangerouslySetInnerHTML={{ __html: qr }}
    />
  );

  return (
    <>
      {standalone || installedNow ? (
        <section className="card mt-8 flex max-w-2xl items-center gap-5 p-5 sm:p-6">
          <HomeScreenPicture kind={android ? "android" : "iphone"} className="w-20 shrink-0 sm:w-24" />
          <div className="min-w-0">
            <IconCheckCircle className="h-8 w-8 text-pine" />
            <p role="status" className="mt-2 text-lg leading-snug text-ink">
              {standalone ? m.installed : m.installedNow}
            </p>
            <Link href={guideHref} className="btn-primary mt-4 px-5">
              {m.start}
              <IconArrow />
            </Link>
          </div>
        </section>
      ) : (
        <>
          {/* On a computer: the code to open this page on the phone, start-aligned beside its words. */}
          <section className={"card mt-8 max-w-2xl flex-col items-start gap-6 p-5 sm:flex-row sm:items-center sm:p-7 " + ON_COMPUTER}>
            {code("h-40 w-40")}
            <div className="min-w-0">
              <p className="font-serif text-h2 text-ink">{m.onComputer}</p>
              <p className="mt-2 break-all text-sm text-sage" dir="ltr">
                {shown}
              </p>
              {shareLink}
            </div>
          </section>

          {/* Where the browser has its own install button, that is the one thing to tap. */}
          {event ? (
            <section className="mt-8 max-w-2xl">
              <button type="button" className="btn-primary w-full gap-3 sm:w-auto sm:px-6" onClick={() => void install()}>
                <IconAddPhone className="h-6 w-6" />
                {m.installButton}
              </button>
              <p className="mt-3 text-base text-sage">{m.installHint}</p>
            </section>
          ) : null}

          <p className={"mt-8 max-w-2xl border-s-2 px-4 py-3 text-base leading-relaxed " + IN_APP + " " + NOT_ON_COMPUTER}>
            {m.inApp}
          </p>

          <div data-guide-pick className="mt-8">
            <p id="phone-pick" className="text-lg text-ink">
              {m.pick}
            </p>
            <div role="group" aria-labelledby="phone-pick" className="mt-3 flex flex-wrap gap-2">
              {GUIDES.map((g) => (
                <button
                  key={g}
                  type="button"
                  aria-pressed={guide === g}
                  onClick={() => document.documentElement.setAttribute(GUIDE_ATTRIBUTE, g)}
                  className="min-h-[44px] rounded-control border border-mist bg-surface px-3.5 py-1.5 text-label font-medium text-ink transition-colors hover:border-edge aria-pressed:border-pine aria-pressed:bg-pine/[0.06] aria-pressed:font-semibold aria-pressed:text-pine aria-pressed:shadow-[inset_0_0_0_1px_rgb(var(--c-pine))]"
                >
                  {m.browsers[g]}
                </button>
              ))}
            </div>
          </div>

          {children}
        </>
      )}

      <section aria-labelledby="phone-help" className={"mt-12 max-w-2xl border-t border-mist pt-8 " + NOT_ON_COMPUTER}>
        <h2 id="phone-help" className="font-serif text-h2 text-ink">
          {m.helpTitle}
        </h2>
        <div className="mt-4 flex flex-wrap items-center gap-6">
          {code("h-36 w-36")}
          <div className="min-w-[13rem] flex-1">
            <p className="text-lg leading-snug text-ink">{m.helpBody}</p>
            {shareLink}
          </div>
        </div>
      </section>

      {standalone || installedNow ? null : (
        <div className="mt-12 border-t border-mist pt-8">
          {/* One main button a screen: the install button, where the browser offers one. */}
          <Link href={guideHref} className={event ? "btn-ghost px-6" : "btn-primary px-6"}>
            {m.start}
            <IconArrow />
          </Link>
        </div>
      )}
    </>
  );
}
