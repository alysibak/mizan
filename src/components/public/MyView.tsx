import type { Metadata } from "next";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import JsonLd from "@/components/JsonLd";
import MyZakatHub from "@/components/public/MyZakat";
import { FaqList } from "@/components/public/LandingView";
import { myWords } from "@/components/public/my-words";
import { LOCALE_INFO, languageAlternates, localePath, type Locale } from "@/i18n/config";
import { messagesFor } from "@/i18n/messages";
import { faqJsonLd } from "@/lib/faq";
import { readNeighboursMode } from "@/lib/neighbours";
import { siteUrl } from "@/lib/site";

const PATH = "/my";

export function myMetadata(locale: Locale): Metadata {
  const m = messagesFor(locale).my;
  const url = localePath(locale, PATH);
  return {
    title: m.metaTitle,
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
 * My zakat: one person's zakat year, kept on their phone. The page is the
 * tool, then a few plain answers.
 */
export default function MyView({ locale }: { locale: Locale }) {
  const all = messagesFor(locale);
  const m = all.my;
  return (
    <div className="min-h-screen">
      <SiteHeader locale={locale} />
      {/* One column, set at the start of the header's frame. */}
      <main className="mx-auto max-w-6xl px-gutter pb-16 pt-6 md:px-10 md:pt-10">
        <div className="max-w-3xl">
          <header className="max-w-2xl">
            <p className="eyebrow">{m.eyebrow}</p>
            <h1 className="mt-2 font-serif text-h1 text-ink sm:text-h1-lg">{m.title}</h1>
            <p className="mt-3 text-base leading-relaxed text-sage">{m.lede}</p>
          </header>

          <div className="mt-8">
            <MyZakatHub
              locale={locale}
              w={myWords(all)}
              // Real needs near you are listed in English for now.
              neighbours={locale === "en" && readNeighboursMode(process.env.NEIGHBOURS) === "on"}
            />
          </div>

          <section className="mt-14 print:hidden" aria-labelledby="faq-title">
            <h2 id="faq-title" className="font-serif text-h2 text-ink">
              {m.faqTitle}
            </h2>
            <FaqList items={m.faq} />
          </section>
        </div>
      </main>
      <SiteFooter locale={locale} path={PATH} />
      <JsonLd data={faqJsonLd(m.faq)} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: m.appName,
          url: new URL(localePath(locale, PATH), siteUrl()).toString(),
          inLanguage: locale,
          applicationCategory: "FinanceApplication",
          operatingSystem: "Any",
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          description: m.metaDescription,
        }}
      />
    </div>
  );
}
