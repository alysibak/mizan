import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import JsonLd from "@/components/JsonLd";
import Bold from "@/components/public/Bold";
import { FaqList } from "@/components/public/LandingView";
import { faqJsonLd, type Faq } from "@/lib/faq";
import { PAGE_ICONS } from "@/components/pageIcons";
import { IconArrow, IconChevron } from "@/components/icons";
import { SITE_NAME, siteUrl } from "@/lib/site";
import { LOCALE_INFO, isLocalizedPath, languageAlternates, localePath, type Locale } from "@/i18n/config";
import { messagesFor } from "@/i18n/messages";

export interface ToolPageCopy {
  path: string;
  metaTitle: string;
  metaDescription: string;
  /** schema.org WebApplication name. */
  appName: string;
  eyebrow: string;
  title: string;
  lede: string;
  sections: { heading: string; body: React.ReactNode }[];
  faq: Faq[];
  /** A guide is an article: no tool, and Article rather than app data. */
  kind?: "tool" | "guide";
  /** YYYY-MM-DD the content was last checked (guides). */
  updated?: string;
  /**
   * Where a visitor goes once the tool has answered them, shown straight
   * under it, so no page is a dead end. Icons are keys of PAGE_ICONS.
   */
  next?: { href: string; label: string; icon: string }[];
}

/** A page in every language names the others; one in English only does not. */
/** A paragraph with one link in it, where its words have {link}. */
export function LinkedText({ text, href, label }: { text: string; href: string; label: string }) {
  const [before, after = ""] = text.split("{link}");
  return (
    <p>
      <Bold text={before} />
      <Link href={href} className="text-pine hover:underline">
        {label}
      </Link>
      <Bold text={after} />
    </p>
  );
}

export function toolMetadata(copy: ToolPageCopy, locale: Locale = "en"): Metadata {
  const url = localePath(locale, copy.path);
  const translated = isLocalizedPath(copy.path);
  return {
    title: copy.metaTitle,
    description: copy.metaDescription,
    alternates: translated ? { canonical: url, languages: languageAlternates(copy.path) } : { canonical: url },
    openGraph: {
      title: copy.metaTitle,
      description: copy.metaDescription,
      url,
      ...(translated ? { locale: LOCALE_INFO[locale].og } : {}),
    },
    twitter: { title: copy.metaTitle, description: copy.metaDescription },
  };
}

/**
 * A free tool's public page: the tool first, then what it rests on and its
 * questions, folded. Guides use the same page, open, with a call to the
 * calculator in place of a tool.
 */
export default function ToolPage({
  copy,
  children,
  after,
  locale = "en",
}: {
  copy: ToolPageCopy;
  children: React.ReactNode;
  /** Shown after the FAQ, before the other tools (e.g. related guides). */
  after?: React.ReactNode;
  /** The page's language; most tools are in English only so far. */
  locale?: Locale;
}) {
  const { common } = messagesFor(locale);
  const url = new URL(localePath(locale, copy.path), siteUrl()).toString();
  return (
    <div className="min-h-screen">
      <SiteHeader locale={locale} />
      {/* One column, set at the start of the header's frame. */}
      <main className="mx-auto max-w-6xl px-gutter pb-16 pt-6 md:px-10 md:pt-10">
        <div className="max-w-3xl">
        <header className="max-w-2xl">
          <p className="eyebrow">{copy.eyebrow}</p>
          <h1 className="mt-2 font-serif text-h1 text-ink sm:text-h1-lg">
            {copy.title}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-sage">
            {copy.lede}
          </p>
        </header>

        <div className="mt-8">{children}</div>

        {copy.next?.length ? <NextSteps steps={copy.next} title={common.whatNext} /> : null}

        {copy.kind === "guide" ? (
          <div className="mt-16 space-y-10 print:hidden">
            {copy.sections.map((s) => (
              <section key={s.heading} className="space-y-3">
                <h2 className="font-serif text-h2 text-ink">{s.heading}</h2>
                <div className="space-y-3 text-base leading-relaxed text-sage">
                  {s.body}
                </div>
              </section>
            ))}
          </div>
        ) : (
          // On a tool, the reasons are there for whoever wants them, folded.
          <div className="mt-12 divide-y divide-mist border-y border-mist print:hidden">
            {copy.sections.map((s) => (
              <details key={s.heading} className="group">
                <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-4 py-3 [&::-webkit-details-marker]:hidden">
                  <h2 className="font-serif text-xl text-ink">{s.heading}</h2>
                  <IconChevron className="h-5 w-5 shrink-0 text-sage transition-transform duration-200 group-open:rotate-180" />
                </summary>
                <div className="space-y-3 pb-5 text-base leading-relaxed text-sage">{s.body}</div>
              </details>
            ))}
          </div>
        )}

        <section className="mt-12 print:hidden" aria-labelledby="faq-title">
          <h2 id="faq-title" className="font-serif text-h2 text-ink">
            {common.questions}
          </h2>
          <FaqList items={copy.faq} />
        </section>

        {after}
        </div>
      </main>
      <SiteFooter locale={locale} path={isLocalizedPath(copy.path) ? copy.path : "/"} />
      <JsonLd data={faqJsonLd(copy.faq)} />
      <JsonLd
        data={
          copy.kind === "guide"
            ? {
                "@context": "https://schema.org",
                "@type": "Article",
                headline: copy.title,
                description: copy.metaDescription,
                url,
                inLanguage: locale,
                dateModified: copy.updated,
                publisher: { "@type": "Organization", name: SITE_NAME },
              }
            : {
                "@context": "https://schema.org",
                "@type": "WebApplication",
                name: copy.appName,
                url,
                inLanguage: locale,
                applicationCategory: "FinanceApplication",
                operatingSystem: "Any",
                offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
                description: copy.metaDescription,
              }
        }
      />
    </div>
  );
}

/** "What next?": the obvious next pages, as big picture buttons. */
export function NextSteps({
  steps,
  title = "What next?",
}: {
  steps: { href: string; label: string; icon: string }[];
  title?: string;
}) {
  return (
    <nav className="mt-12 print:hidden" aria-labelledby="next-steps">
      <h2 id="next-steps" className="font-serif text-h2 text-ink">
        {title}
      </h2>
      {/* Lines of the register: the page's pictogram, its name, an arrow. */}
      <ul className="mt-3 grid border-t border-mist sm:grid-cols-2 sm:gap-x-8">
        {steps.map((step) => {
          const Icon = PAGE_ICONS[step.icon];
          return (
            <li key={step.href} className="border-b border-mist">
              <Link href={step.href} className="group flex min-h-[64px] items-center gap-4 py-3">
                {Icon ? <Icon className="h-6 w-6 shrink-0 text-sage" /> : null}
                <span className="flex-1 text-base font-semibold text-ink">{step.label}</span>
                <IconArrow className="h-5 w-5 shrink-0 text-pine transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
