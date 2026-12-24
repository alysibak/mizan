import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import WhoCanReceive from "@/components/public/WhoCanReceive";
import { EightGroups } from "@/components/public/Visuals";
import { EvidenceKey } from "@/components/public/Evidence";
import { LOCALE_INFO, languageAlternates, localePath, type Locale } from "@/i18n/config";
import { messagesFor } from "@/i18n/messages";

export function whoMetadata(locale: Locale): Metadata {
  const m = messagesFor(locale).who;
  const url = localePath(locale, "/who-can-receive");
  return {
    title: { absolute: m.metaTitle },
    description: m.metaDescription,
    alternates: { canonical: url, languages: languageAlternates("/who-can-receive") },
    openGraph: {
      title: m.metaTitle,
      description: m.metaDescription,
      url,
      locale: LOCALE_INFO[locale].og,
    },
  };
}

/** Who your zakat can go to, person by person. */
export default function WhoView({ locale }: { locale: Locale }) {
  const all = messagesFor(locale);
  const m = all.who;
  return (
    <div className="min-h-screen">
      <SiteHeader locale={locale} />
      <main className="mx-auto max-w-6xl px-gutter pb-20 pt-6 md:px-10 md:pt-10">
        {/* One column at the start of the header's frame. */}
        <div className="max-w-2xl">
        <header>
          <p className="eyebrow">{m.eyebrow}</p>
          <h1 className="mt-2 font-serif text-h1 text-ink sm:text-h1-lg">{m.title}</h1>
          <p className="mt-4 text-lg leading-relaxed text-sage">{m.lede}</p>
        </header>
        <div className="mt-6">
          <WhoCanReceive
            m={m}
            lang={locale}
            listen={all.common.listen}
            stop={all.common.stopListening}
            share={{
              label: all.common.shareAnswer,
              labels: all.common.share,
              path: localePath(locale, "/who-can-receive"),
            }}
            evidenceSuffix={all.common.inEnglish}
          />
        </div>
        {/* About the sources inside each answer: after the answers, not before. */}
        <div className="mt-4">
          <EvidenceKey suffix={all.common.inEnglish} />
        </div>
        <div className="mt-12">
          <EightGroups title={all.give.eight.title} groups={m.groups} label={m.eight} />
        </div>
        <p className="mt-4 text-sm text-sage">
          {m.ask}{" "}
          <Link href={localePath(locale, "/sources")} className="text-pine hover:underline">
            {all.sources.nav}
          </Link>
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link href={localePath(locale, "/guide")} className="btn-primary px-5 py-3 text-base">
            {all.start.ctaGuide}
          </Link>
        </div>
      </div>
      </main>
      <SiteFooter locale={locale} path="/who-can-receive" />
    </div>
  );
}
