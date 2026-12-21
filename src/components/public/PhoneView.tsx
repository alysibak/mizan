import type { Metadata } from "next";
import { renderSVG } from "uqr";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { IconTick } from "@/components/icons";
import PhoneGuides from "@/components/public/PhoneGuides";
import PhoneInstall from "@/components/public/PhoneInstall";
import { HomeScreenPicture } from "@/components/public/PhonePictures";
import { LOCALE_INFO, languageAlternates, localePath, type Locale } from "@/i18n/config";
import { messagesFor } from "@/i18n/messages";
import { BROWSER_SCRIPT } from "@/lib/device";
import { siteUrl } from "@/lib/site";

const PATH = "/phone";

export function phoneMetadata(locale: Locale): Metadata {
  const m = messagesFor(locale).phone;
  const url = localePath(locale, PATH);
  return {
    title: { absolute: m.metaTitle },
    description: m.metaDescription,
    alternates: { canonical: url, languages: languageAlternates(PATH) },
    openGraph: { title: m.metaTitle, description: m.metaDescription, url, locale: LOCALE_INFO[locale].og },
  };
}

/** Without scripts nothing names the browser, so every browser's steps show, and no row to pick one. */
const NO_SCRIPT_CSS = "[data-guide]{display:block!important}[data-guide-pick]{display:none!important}";

/**
 * "Put Mizan on your phone", for people who have never added a website to
 * their home screen: the browser's own install button where there is one,
 * the steps for the visitor's own browser with a picture each where there is
 * not, and a code a helper can show so the page opens on someone else's
 * phone.
 */
export default function PhoneView({ locale }: { locale: Locale }) {
  const all = messagesFor(locale);
  const m = all.phone;
  const page = new URL(localePath(locale, PATH), siteUrl());
  // The box around it carries the label; the drawing itself is decoration.
  const qr = renderSVG(page.toString(), {
    border: 0,
    ecc: "M",
    blackColor: "#000000",
    whiteColor: "#ffffff",
  }).replace("<svg", '<svg aria-hidden="true" focusable="false"');

  return (
    <div className="relative min-h-screen overflow-x-clip bg-porcelain bg-pine-wash">
      <div className="pointer-events-none absolute inset-0 bg-grain opacity-80" aria-hidden />
      <SiteHeader locale={locale} />
      {/* Wide enough for four phones side by side; the words keep to a narrower column. */}
      <main className="relative z-10 mx-auto max-w-5xl px-5 pb-20 pt-8 md:px-10">
        <header className="flex max-w-2xl items-end gap-8">
          <div className="min-w-0 flex-1">
            <p className="eyebrow">{m.eyebrow}</p>
            <h1 className="mt-2 font-serif text-4xl leading-tight text-ink sm:text-5xl">{m.title}</h1>
            <p className="mt-4 text-lg leading-relaxed text-sage">{m.lede}</p>
            <ul className="mt-5 flex flex-wrap gap-2">
              {m.benefits.map((b) => (
                <li
                  key={b}
                  className="inline-flex items-center gap-1.5 rounded-full border border-pine/25 bg-pine/5 px-3 py-1.5 text-sm font-medium text-pine"
                >
                  <IconTick />
                  {b}
                </li>
              ))}
            </ul>
          </div>
          <HomeScreenPicture className="hidden w-32 shrink-0 sm:block" />
        </header>
        {/* Names the visitor's browser on <html> before the steps below are drawn (lib/device). */}
        <script dangerouslySetInnerHTML={{ __html: BROWSER_SCRIPT }} />
        <noscript>
          <style dangerouslySetInnerHTML={{ __html: NO_SCRIPT_CSS }} />
        </noscript>
        <PhoneInstall
          m={m}
          guideHref={localePath(locale, "/guide")}
          qr={qr}
          pageUrl={page.toString()}
          shown={`${page.host}${page.pathname}`}
        >
          <PhoneGuides m={m} locale={locale} />
        </PhoneInstall>
      </main>
      <SiteFooter locale={locale} path={PATH} />
    </div>
  );
}
