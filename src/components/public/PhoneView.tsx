import type { Metadata } from "next";
import { renderSVG } from "uqr";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { IconTick } from "@/components/icons";
import PhoneInstall from "@/components/public/PhoneInstall";
import { HomeScreenPicture } from "@/components/public/PhonePictures";
import { LOCALE_INFO, languageAlternates, localePath, type Locale } from "@/i18n/config";
import { messagesFor } from "@/i18n/messages";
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

/**
 * "Put Mizan on your phone", for people who have never added a website to
 * their home screen: the phone's own install button where there is one, the
 * three taps with pictures where there is not, and a code a helper can show
 * so the page opens on someone else's phone.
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
      <main className="relative z-10 mx-auto max-w-2xl px-5 pb-20 pt-8 md:px-10">
        <header className="flex items-end gap-8">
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
        <PhoneInstall
          m={m}
          locale={locale}
          guideHref={localePath(locale, "/guide")}
          qr={qr}
          pageUrl={page.toString()}
          shown={`${page.host}${page.pathname}`}
        />
      </main>
      <SiteFooter locale={locale} path={PATH} />
    </div>
  );
}
