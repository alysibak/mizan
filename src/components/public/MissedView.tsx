import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import JsonLd from "@/components/JsonLd";
import ReadAloud from "@/components/ReadAloud";
import MissedTally from "@/components/public/MissedTally";
import { FaqList } from "@/components/public/LandingView";
import { LOCALE_INFO, languageAlternates, localePath, type Locale } from "@/i18n/config";
import { messagesFor } from "@/i18n/messages";
import { faqJsonLd } from "@/lib/faq";

const PATH = "/missed-years";

export function missedMetadata(locale: Locale): Metadata {
  const m = messagesFor(locale).missed;
  const url = localePath(locale, PATH);
  return {
    title: { absolute: m.metaTitle },
    description: m.metaDescription,
    alternates: { canonical: url, languages: languageAlternates(PATH) },
    openGraph: {
      title: m.metaTitle,
      description: m.metaDescription,
      url,
      locale: LOCALE_INFO[locale].og,
    },
    twitter: { title: m.metaTitle, description: m.metaDescription },
  };
}

/**
 * For someone who has never paid zakat, or missed years of it: reassurance
 * first, then a tally of what is owed, a plan to pay it, and plain answers.
 */
export default function MissedView({ locale }: { locale: Locale }) {
  const all = messagesFor(locale);
  const m = all.missed;
  return (
    <div className="min-h-screen">
      <SiteHeader locale={locale} />
      {/* One column at the start of the header's frame, as on every tool. */}
      <main className="mx-auto max-w-6xl px-gutter pb-16 pt-6 md:px-10 md:pt-10">
        <div className="max-w-3xl">
        <header className="max-w-2xl">
          <div className="flex items-center justify-between gap-3">
            <p className="eyebrow">{m.eyebrow}</p>
            <ReadAloud
              text={`${m.title}. ${m.lede}`}
              lang={locale}
              listen={all.common.listen}
              stop={all.common.stopListening}
            />
          </div>
          <h1 className="mt-2 font-serif text-h1 text-ink sm:text-h1-lg">{m.title}</h1>
          <p className="mt-3 text-lg leading-relaxed text-sage">{m.lede}</p>
        </header>

        <div className="mt-8">
          <MissedTally m={m} calc={all.calc} locale={locale} />
        </div>

        <section className="mt-14" aria-labelledby="steps">
          <div className="flex items-start justify-between gap-3">
            <h2 id="steps" className="font-serif text-h2 text-ink">
              {m.stepsTitle}
            </h2>
            <ReadAloud
              text={`${m.stepsTitle}. ${m.steps.join(" ")}`}
              lang={locale}
              listen={all.common.listen}
              stop={all.common.stopListening}
            />
          </div>
          <ol className="mt-4 divide-y divide-mist border-y border-mist">
            {m.steps.map((step, i) => (
              <li key={step} className="flex gap-4 py-4">
                <span className="w-4 shrink-0 font-serif text-xl leading-snug text-brassDeep nums" aria-hidden>
                  {i + 1}
                </span>
                <p className="text-base leading-relaxed text-ink">{step}</p>
              </li>
            ))}
          </ol>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={localePath(locale, "/guide")} className="btn-primary px-5">
              {m.guideLink}
            </Link>
            <Link href={localePath(locale, "/who-can-receive")} className="btn-ghost px-5">
              {m.whoLink}
            </Link>
          </div>
        </section>

        <section className="mt-14" aria-labelledby="faq-title">
          <h2 id="faq-title" className="font-serif text-h2 text-ink">
            {m.faqTitle}
          </h2>
          <FaqList items={m.faq} />
        </section>
        </div>
      </main>
      <SiteFooter locale={locale} path={PATH} />
      <JsonLd data={faqJsonLd(m.faq)} />
    </div>
  );
}
