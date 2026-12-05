import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Noto_Naskh_Arabic, Noto_Nastaliq_Urdu } from "next/font/google";
import HtmlLang from "@/components/HtmlLang";
import { VoiceLanguage } from "@/components/SpeakAmount";
import { LOCALE_INFO, PREFIXED_LOCALES, isLocale } from "@/i18n/config";
import { messagesFor } from "@/i18n/messages";

// Arabic and Urdu need a face with Arabic script; Latin text and digits fall
// back to the site's own faces.
const naskh = Noto_Naskh_Arabic({
  subsets: ["arabic"],
  variable: "--font-naskh",
  display: "swap",
});

// Urdu is read in Nastaliq in Pakistan and India; Naskh looks foreign to many
// readers there. Only Urdu pages load it.
const nastaliq = Noto_Nastaliq_Urdu({
  subsets: ["arabic"],
  variable: "--font-nastaliq",
  display: "swap",
  preload: false,
});

// Only the languages Mizan has; anything else under this segment is a 404
// without rendering (and without caching a page for each path a bot tries).
export const dynamicParams = false;

export function generateStaticParams() {
  return PREFIXED_LOCALES.map((locale) => ({ locale }));
}

/** Adding Mizan to the home screen from these pages gives an app in this language. */
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) && locale !== "en" ? { manifest: `/${locale}/manifest.webmanifest` } : {};
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale) || locale === "en") notFound();
  const { dir } = LOCALE_INFO[locale];
  return (
    <div
      lang={locale}
      dir={dir}
      className={
        locale === "ur"
          ? `${naskh.variable} ${nastaliq.variable} script-arabic script-urdu`
          : dir === "rtl"
            ? `${naskh.variable} script-arabic`
            : locale === "bn"
              ? "script-bengali"
              : undefined
      }
    >
      <HtmlLang lang={locale} dir={dir} />
      <VoiceLanguage locale={locale} labels={messagesFor(locale).common.voice}>
        {children}
      </VoiceLanguage>
    </div>
  );
}
