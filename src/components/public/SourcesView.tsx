import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import ReadAloud from "@/components/ReadAloud";
import { LOCALE_INFO, fmt, languageAlternates, localePath, type Locale } from "@/i18n/config";
import { messagesFor } from "@/i18n/messages";
import { scholarReview } from "@/lib/review";
import { contactEmail } from "@/lib/legal";
import { readableDay } from "@/lib/dates";

const PATH = "/sources";

export function sourcesMetadata(locale: Locale): Metadata {
  const m = messagesFor(locale).sources;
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
  };
}

/** Each rule the pages use, beside the verse or hadith it rests on. */
export default function SourcesView({ locale }: { locale: Locale }) {
  const all = messagesFor(locale);
  const m = all.sources;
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
        <ReviewNote locale={locale} m={m.review} />
        {/* A numbered register, each rule over the text it rests on. */}
        <ol className="mt-10 border-t border-mist">
          {m.items.map((item, i) => (
            <li key={item.rule} className="flex gap-4 border-b border-mist py-6">
              <span aria-hidden="true" className="w-6 shrink-0 font-serif text-2xl leading-none text-brassDeep nums">
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 font-serif text-xl leading-snug text-ink">
                  {item.rule}
                </p>
                <ReadAloud
                  text={`${item.rule} ${item.source}`}
                  lang={locale}
                  listen={all.common.listen}
                  stop={all.common.stopListening}
                />
              </div>
              <p className="mt-3 border-s-2 border-brass/60 ps-3 text-base leading-relaxed text-sage">
                {item.source}
              </p>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-8 text-sm leading-relaxed text-sage">{m.note}</p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link href={localePath(locale, "/guide")} className="btn-primary px-5 py-3 text-base">
            {all.start.ctaGuide}
          </Link>
        </div>
      </div>
      </main>
      <SiteFooter locale={locale} path={PATH} />
    </div>
  );
}


/** Who has reviewed these rulings, or plainly that no one has yet. */
function ReviewNote({ locale, m }: { locale: Locale; m: { none: string; done: string; ask: string } }) {
  const review = scholarReview();
  const email = contactEmail();
  return (
    <div role="note" className={"mt-6 border-s-2 py-1 ps-4 text-base leading-relaxed text-ink " + (review ? "border-pine" : "border-brass")}>
      {review ? (
        <p>{fmt(m.done, { name: review.by, date: readableDay(review.on, LOCALE_INFO[locale].intl) })}</p>
      ) : (
        <>
          <p>{m.none}</p>
          {email ? <p className="mt-1 text-sage">{fmt(m.ask, { email })}</p> : null}
        </>
      )}
    </div>
  );
}
