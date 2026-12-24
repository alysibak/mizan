import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import ZakatCalculator from "@/components/ZakatCalculator";
import JsonLd from "@/components/JsonLd";
import { FaqList } from "@/components/public/LandingView";
import ShareButton from "@/components/public/ShareButton";
import { LOCALE_INFO, languageAlternates, localePath, type Locale } from "@/i18n/config";
import { messagesFor } from "@/i18n/messages";
import { faqJsonLd } from "@/lib/faq";
import { siteUrl } from "@/lib/site";

export function calculatorMetadata(locale: Locale): Metadata {
  const m = messagesFor(locale).calculatorPage;
  const url = localePath(locale, "/calculator");
  return {
    title: m.metaTitle,
    description: m.metaDescription,
    alternates: { canonical: url, languages: languageAlternates("/calculator") },
    openGraph: {
      title: m.metaTitle,
      description: m.metaDescription,
      url,
      locale: LOCALE_INFO[locale].og,
    },
    twitter: { title: m.metaTitle, description: m.metaDescription },
  };
}

/** The public calculator page in one language. */
export default function CalculatorView({ locale }: { locale: Locale }) {
  const all = messagesFor(locale);
  const m = all.calculatorPage;
  const inEnglish = all.common.inEnglish;
  const url = new URL(localePath(locale, "/calculator"), siteUrl()).toString();
  const [before, middle, after] = m.faqFooter.split(/\{method\}|\{trust\}/);

  return (
    <div className="min-h-screen pb-20 lg:pb-0">
      <SiteHeader locale={locale} />
      <main className="mx-auto max-w-6xl px-gutter pb-16 pt-6 md:px-10 md:pt-10">
        <header className="max-w-2xl">
          <p className="eyebrow">{m.eyebrow}</p>
          <h1 className="mt-2 font-serif text-h1 text-ink sm:text-h1-lg">{m.title}</h1>
          <p className="mt-3 text-base leading-relaxed text-sage">{m.lede}</p>
          <p className="mt-2">
            <Link
              href={localePath(locale, "/guide")}
              className="inline-flex min-h-[44px] items-center text-label font-semibold text-pine underline decoration-pine/40 decoration-1 underline-offset-[0.25em] hover:decoration-pine"
            >
              {all.calc.guideLink}
            </Link>
          </p>
        </header>

        <div className="mt-6 sm:mt-10">
          <ZakatCalculator
            m={all.calc}
            explain={all.guide.steps}
            locale={locale}
            myLink={all.my.fromCalc}
            giveLink={all.give.fromCalc}
            currencyWords={{ amountsIn: all.guide.amountsIn, change: all.guide.changeCurrency }}
          />
        </div>

        <div className="mt-8">
          <ShareButton
            label={all.calc.share}
            text={all.calc.shareText}
            path={localePath(locale, "/calculator")}
            labels={all.common.share}
          />
        </div>

        {/* The three steps in brief, for wider screens, under a hairline. On a
            phone the calculator above already walks through them, one card each. */}
        <section className="mt-16 hidden gap-10 border-t border-mist pt-8 md:grid md:grid-cols-3" aria-labelledby="how">
          <h2 id="how" className="sr-only">
            {m.howTitle}
          </h2>
          {m.how.map((step) => (
            <div key={step.title}>
              <p className="font-serif text-xl text-ink">{step.title}</p>
              <p className="mt-2 text-base leading-relaxed text-sage">{step.body}</p>
            </div>
          ))}
        </section>

        <section id="faq" className="mt-12 max-w-3xl scroll-mt-6 sm:mt-20" aria-labelledby="faq-title">
          <h2 id="faq-title" className="font-serif text-h2 text-ink">
            {m.faqTitle}
          </h2>
          <FaqList items={all.faq} />
          <p className="mt-6 text-sm text-sage">
            {before}
            <Link href="/method" className="text-pine hover:underline">
              {all.common.footer.method + inEnglish}
            </Link>
            {middle}
            <Link href={localePath(locale, "/sources")} className="text-pine hover:underline">
              {all.sources.nav}
            </Link>
            {after}
          </p>
        </section>
      </main>
      <SiteFooter locale={locale} path="/calculator" />
      <JsonLd data={faqJsonLd(all.faq)} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: m.appName,
          url,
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
