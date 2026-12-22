import { Gulzar, IBM_Plex_Sans_Arabic, Markazi_Text, Noto_Naskh_Arabic, Noto_Sans_Bengali, Tiro_Bangla } from "next/font/google";
import HtmlLang from "@/components/HtmlLang";
import RememberLanguage from "@/components/RememberLanguage";
import { VoiceLanguage } from "@/components/SpeakAmount";
import { LOCALE_INFO, type Locale } from "@/i18n/config";
import { messagesFor } from "@/i18n/messages";

// Each script's own faces, loaded only by the pages written in it and never
// preloaded: the browser fetches a face when the page's words need it. Latin
// letters and figures stay in the site's Latin faces (globals.css puts them
// first), so a figure is tabular in every language.

// Arabic: Markazi Text for headings, IBM Plex Sans Arabic for text and controls.
const markazi = Markazi_Text({
  subsets: ["arabic"],
  variable: "--font-markazi",
  display: "swap",
  preload: false,
});
const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "600"],
  variable: "--font-plex-arabic",
  display: "swap",
  preload: false,
});

// Urdu is read in Nastaliq in Pakistan and India; Naskh looks foreign to many
// readers there. Gulzar sets tighter than other Nastaliq faces, so lines need
// less room.
const gulzar = Gulzar({
  subsets: ["arabic"],
  weight: "400",
  variable: "--font-gulzar",
  display: "swap",
  preload: false,
});

// A verse of the Quran keeps Naskh, which carries its marks (see .quran).
const naskh = Noto_Naskh_Arabic({
  subsets: ["arabic"],
  variable: "--font-naskh",
  display: "swap",
  preload: false,
});

// Bengali: Tiro Bangla for headings, Noto Sans Bengali for text.
const tiroBangla = Tiro_Bangla({
  subsets: ["bengali"],
  weight: "400",
  variable: "--font-tiro-bangla",
  display: "swap",
  preload: false,
});
const notoBengali = Noto_Sans_Bengali({
  subsets: ["bengali"],
  variable: "--font-noto-bengali",
  display: "swap",
  preload: false,
});

function scriptClass(locale: Locale): string | undefined {
  if (locale === "ur") return `${gulzar.variable} ${naskh.variable} script-arabic script-urdu`;
  if (LOCALE_INFO[locale].dir === "rtl") return `${markazi.variable} ${plexArabic.variable} ${naskh.variable} script-arabic`;
  if (locale === "bn") return `${tiroBangla.variable} ${notoBengali.variable} script-bengali`;
  return undefined;
}

/**
 * A page in one language: its direction, its script's typeface, the
 * document's language for screen readers, and the microphone's words. The
 * device remembers the language, so signing in (or out) stays in it.
 */
export default function LanguageFrame({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const { dir } = LOCALE_INFO[locale];
  const voice = (
    <VoiceLanguage locale={locale} labels={messagesFor(locale).common.voice}>
      {children}
    </VoiceLanguage>
  );
  if (locale === "en") {
    return (
      <>
        <RememberLanguage locale="en" />
        {voice}
      </>
    );
  }
  return (
    <div lang={locale} dir={dir} className={scriptClass(locale)}>
      <HtmlLang lang={locale} dir={dir} />
      <RememberLanguage locale={locale} />
      {voice}
    </div>
  );
}
