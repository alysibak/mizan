import type { Metadata } from "next";
import Link from "next/link";
import LanguageMenu from "@/components/LanguageMenu";
import TextSizeToggle from "@/components/TextSizeToggle";
import GetReady from "@/components/public/GetReady";
import GuidedZakat from "@/components/public/GuidedZakat";
import { LOCALE_INFO, languageAlternates, localePath, type Locale } from "@/i18n/config";
import { messagesFor } from "@/i18n/messages";
import { readNeighboursMode } from "@/lib/neighbours";

export function guideMetadata(locale: Locale): Metadata {
  const m = messagesFor(locale).guide;
  const url = localePath(locale, "/guide");
  return {
    title: { absolute: m.metaTitle },
    description: m.metaDescription,
    alternates: { canonical: url, languages: languageAlternates("/guide") },
    openGraph: {
      title: m.metaTitle,
      description: m.metaDescription,
      url,
      locale: LOCALE_INFO[locale].og,
    },
  };
}

/**
 * The calculator as a conversation: one question a screen, full screen like
 * an app. No menu, links or footer while someone answers: only the way back
 * to the start, the question, and the button to go on.
 */
export default function GuideView({ locale }: { locale: Locale }) {
  const all = messagesFor(locale);
  const m = all.guide;
  const home = localePath(locale, "/");
  return (
    <div className="min-h-screen bg-porcelain">
      <header className="sticky top-[env(safe-area-inset-top,0px)] z-20 border-b border-mist bg-porcelain/95 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-5 py-1 md:px-10">
          <Link href={home} className="inline-flex min-h-[44px] items-center font-serif text-xl text-ink">
            Mizan
          </Link>
          <div className="flex items-center gap-1 text-sm">
            {/* Larger text and the language stay at hand; nothing else does. */}
            <TextSizeToggle label={all.common.largerText} />
            <LanguageMenu locale={locale} label={all.common.language} />
          <Link
            href={home}
            aria-label={m.leave}
            title={m.leave}
            className="flex h-11 w-11 items-center justify-center text-3xl leading-none text-sage hover:text-ink"
          >
            <span aria-hidden>×</span>
          </Link>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-5 pb-10 pt-4 md:px-10">
        {/* The first question is the page: a title, then straight to it. */}
        {/* Small, so each question, not the page title, is what is seen first. */}
        <h1 className="text-sm font-semibold uppercase tracking-wide text-sage">{m.title}</h1>
        <div className="mt-3">
          <GetReady m={m.ready}>
          <GuidedZakat
            m={m}
            calc={all.calc}
            speech={{ listen: all.common.listen, stop: all.common.stopListening }}
            share={all.common.share}
            easy={all.common.easy}
            phone={{
              label: all.phone.nav,
              body: all.phone.benefits.join(" · "),
              reminders: all.common.reminders,
              my: all.my.fromGuide,
              give: all.my.give.where,
            }}
            neighbours={locale === "en" && readNeighboursMode(process.env.NEIGHBOURS) === "on"}
            locale={locale}
            inEnglish={all.common.inEnglish}
          />
          </GetReady>
        </div>
      </main>
    </div>
  );
}
