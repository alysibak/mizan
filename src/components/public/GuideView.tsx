import type { Metadata } from "next";
import Link from "next/link";
import LanguageMenu from "@/components/LanguageMenu";
import TextSizeToggle from "@/components/TextSizeToggle";
import { IconClose } from "@/components/icons";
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
    // One screen tall at least, so on a phone each question's buttons sit at
    // the foot of the screen, under the thumb.
    <div className="flex min-h-[100dvh] flex-col bg-porcelain">
      <header className="sticky top-0 z-20 border-b border-mist bg-porcelain pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-x-3 px-gutter py-1 md:px-10">
          <Link href={home} className="inline-flex min-h-[44px] items-center font-serif text-[1.375rem] text-ink">
            Mizan
          </Link>
          {/* Pulled into the margin so the cross lines up with the page's edge, but never past the screen's. */}
          <div className="-me-[min(0.625rem,4vw)] ms-auto flex items-center gap-0.5 text-sm">
            {/* Larger text and the language stay at hand; nothing else does. */}
            <TextSizeToggle label={all.common.largerText} />
            <LanguageMenu locale={locale} label={all.common.language} />
            <Link
              href={home}
              aria-label={m.leave}
              title={m.leave}
              className="flex h-11 w-11 items-center justify-center text-sage hover:text-ink"
            >
              <IconClose className="h-6 w-6" />
            </Link>
          </div>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-gutter pt-5 sm:pb-12 md:px-10 md:pt-8">
        {/* Small, so each question, not the page title, is what is seen first. */}
        <h1 className="text-sm font-semibold text-sage">{m.title}</h1>
        <div className="mt-3 flex flex-1 flex-col">
          <GetReady m={m.ready}>
            <GuidedZakat
              m={m}
              calc={all.calc}
              speech={{ listen: all.common.listen, stop: all.common.stopListening }}
              share={all.common.share}
              easy={all.common.easy}
              phone={{
                label: all.phone.nav,
                body: all.phone.benefitsLine,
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
