import { Noto_Naskh_Arabic, Noto_Nastaliq_Urdu } from "next/font/google";
import HtmlLang from "@/components/HtmlLang";
import RememberLanguage from "@/components/RememberLanguage";
import { VoiceLanguage } from "@/components/SpeakAmount";
import { LOCALE_INFO, type Locale } from "@/i18n/config";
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

function scriptClass(locale: Locale): string | undefined {
  if (locale === "ur") return `${naskh.variable} ${nastaliq.variable} script-arabic script-urdu`;
  if (LOCALE_INFO[locale].dir === "rtl") return `${naskh.variable} script-arabic`;
  if (locale === "bn") return "script-bengali";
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
