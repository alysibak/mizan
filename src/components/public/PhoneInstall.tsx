"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { IconAddPhone, IconArrow, IconCheckCircle, IconSpeech } from "@/components/icons";
import { HomeScreenPicture, StepPicture, type PhoneKind } from "@/components/public/PhonePictures";
import { track } from "@/lib/analytics";
import { useHydrated } from "@/lib/client-store";
import { isStandalone, thisDevice } from "@/lib/device";
import { getInstallPrompt, promptInstall, subscribeInstallPrompt } from "@/lib/install-prompt";
import { fmt, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages/en";

/**
 * Adding Mizan to the home screen, for someone who has never done it: one
 * button where the phone offers one (Chrome on Android), otherwise the three
 * taps for their phone, each with a picture. On a computer, a code that
 * opens this page on the phone instead.
 */
export default function PhoneInstall({
  m,
  locale,
  guideHref,
  qr,
  pageUrl,
  shown,
}: {
  m: Messages["phone"];
  locale: Locale;
  guideHref: string;
  /** A code for this page, drawn on the server. */
  qr: string;
  pageUrl: string;
  /** The address to read out, without https://. */
  shown: string;
}) {
  const hydrated = useHydrated();
  // Browser-only facts, read after hydration so server and client agree.
  const device = hydrated ? thisDevice() : null;
  const standalone = hydrated && isStandalone();
  const event = useSyncExternalStore(subscribeInstallPrompt, getInstallPrompt, () => null);
  const [installedNow, setInstalledNow] = useState(false);
  const [chosen, setChosen] = useState<PhoneKind | null>(null);
  const kind: PhoneKind = chosen ?? (device?.platform === "android" ? "android" : "iphone");
  const computer = device?.platform === "computer";
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(`${m.shareText} ${pageUrl}`)}`;
  const steps = kind === "iphone" ? m.iphoneSteps : m.androidSteps;
  const note = kind === "iphone" ? m.iphoneNote : m.androidNote;
  // Inside another app, or Chrome on an iPhone: the note comes first, as the first thing to do.
  const noteFirst = Boolean(device && (device.inApp || (kind === "iphone" && device.notSafari)));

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
        <section className="card mt-8 flex items-center gap-5 p-5 sm:p-6">
          <HomeScreenPicture kind={device?.platform === "android" ? "android" : "iphone"} className="w-20 shrink-0 sm:w-24" />
          <div className="min-w-0">
            <IconCheckCircle className="h-8 w-8 text-pine" />
            <p role="status" className="mt-2 text-lg leading-snug text-ink">
              {standalone ? m.installed : m.installedNow}
            </p>
            <Link href={guideHref} className="btn-primary mt-4 px-5 py-3 text-base">
              {m.start}
              <IconArrow />
            </Link>
          </div>
        </section>
      ) : (
        <>
          {computer ? (
            <section className="card mt-8 flex flex-col items-center gap-6 p-6 text-center sm:flex-row sm:p-8 sm:text-start">
              {code("h-44 w-44")}
              <div className="min-w-0">
                <p className="font-serif text-2xl leading-snug text-ink">{m.onComputer}</p>
                <p className="mt-2 break-all font-mono text-sm text-sage" dir="ltr">
                  {shown}
                </p>
                {shareLink}
              </div>
            </section>
          ) : event ? (
            <section className="card mt-8 p-5 text-center sm:p-6">
              <button type="button" className="btn-primary w-full gap-3 py-4 text-lg" onClick={() => void install()}>
                <IconAddPhone className="h-6 w-6" />
                {m.installButton}
              </button>
              <p className="mt-3 text-base text-sage">{m.installHint}</p>
            </section>
          ) : null}

          <section aria-labelledby="phone-which" className="mt-10">
            <h2 id="phone-which" className="font-serif text-2xl text-ink">
              {m.whichPhone}
            </h2>
            <div role="group" aria-labelledby="phone-which" className="mt-4 grid grid-cols-2 gap-2">
              {(["iphone", "android"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={kind === k}
                  onClick={() => setChosen(k)}
                  className={
                    "min-h-[56px] rounded-card border-2 px-4 text-lg font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine/30 " +
                    (kind === k ? "border-pine bg-pine text-porcelain" : "border-mist bg-paper text-ink hover:border-sage")
                  }
                >
                  {m[k]}
                </button>
              ))}
            </div>

            {noteFirst ? (
              <p className="mt-5 border-s-4 border-warn bg-warn/10 px-4 py-3 text-base leading-relaxed text-ink">{note}</p>
            ) : null}

            <ol className="mt-6 space-y-3">
              {steps.map((text, i) => (
                <li key={text} className="card grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 p-4 sm:p-5">
                  <div>
                    <span
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-pine font-serif text-lg text-porcelain nums"
                      aria-hidden
                    >
                      {i + 1}
                    </span>
                    <p className="mt-3 text-lg leading-snug text-ink">
                      <span className="sr-only">{fmt(m.stepLabel, { n: i + 1 })}: </span>
                      {text}
                    </p>
                  </div>
                  <StepPicture kind={kind} step={i} mirrored={locale === "ar"} className="w-24 sm:w-28" />
                </li>
              ))}
            </ol>

            {noteFirst ? null : <p className="mt-4 text-base leading-relaxed text-sage">{note}</p>}

            <div className="mt-6 flex items-center gap-4 border border-pine/30 bg-pine/5 p-4">
              <HomeScreenPicture kind={kind} className="w-14 shrink-0" />
              <p className="text-lg leading-snug text-ink">{m.done}</p>
            </div>
          </section>
        </>
      )}

      {computer ? null : (
        <section aria-labelledby="phone-help" className="mt-12 border-t border-mist pt-8">
          <h2 id="phone-help" className="font-serif text-2xl text-ink">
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
      )}

      {standalone || installedNow ? null : (
        <div className="mt-12 border-t border-mist pt-8">
          <Link href={guideHref} className="btn-primary px-6 py-3 text-base">
            {m.start}
            <IconArrow />
          </Link>
        </div>
      )}
    </>
  );
}
