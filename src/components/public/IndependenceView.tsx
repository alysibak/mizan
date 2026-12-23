import type { Metadata } from "next";
import Link from "next/link";
import AboutFrame from "@/components/AboutFrame";
import { LOCALE_INFO, fmt, languageAlternates, localePath, type Locale } from "@/i18n/config";
import { withParts } from "@/i18n/app/formats";
import { messagesFor } from "@/i18n/messages";
import { readableDay } from "@/lib/dates";
import { donateUrl } from "@/lib/donate";
import { namedOperator } from "@/lib/legal";
import { scholarReview } from "@/lib/review";

const PATH = "/independence";
// Underlined: in running text, colour alone does not set a link apart.
const LINK = "text-pine underline decoration-1 underline-offset-[0.18em] hover:text-ink";

export function independenceMetadata(locale: Locale): Metadata {
  const m = messagesFor(locale).independencePage;
  const url = localePath(locale, PATH);
  return {
    title: m.metaTitle,
    description: m.metaDescription,
    alternates: { canonical: url, languages: languageAlternates(PATH) },
    openGraph: { title: m.metaTitle, description: m.metaDescription, url, locale: LOCALE_INFO[locale].og },
  };
}

/** The page in one language. Privacy and the method are in English, and their links say so. */
function Independence({ locale }: { locale: Locale }) {
  const all = messagesFor(locale);
  const m = all.independencePage;
  const inEnglish = all.common.inEnglish;
  const review = scholarReview();
  const donate = donateUrl();
  const operator = namedOperator();
  const privacy = (
    <Link href="/privacy" className={LINK}>
      {m.privacy + inEnglish}
    </Link>
  );
  return (
    <>
      <p className="eyebrow mt-4">{m.eyebrow}</p>
      <h1 className="mt-2 font-serif text-h1 text-ink sm:text-h1-lg">{m.title}</h1>
      <p className="mt-4 text-base leading-relaxed text-sage">{m.lede}</p>

      <section className="mt-8 space-y-4">
        <h2 className="font-serif text-2xl text-ink">{m.neverTitle}</h2>
        <ul className="list-disc space-y-3 ps-5 text-base leading-relaxed text-sage">
          {[m.ads, m.data, m.money, m.steering].map((promise) => (
            <li key={promise.lead}>
              <strong className="text-ink">{promise.lead}</strong> {withParts(promise.text, { link: privacy })}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10 space-y-3">
        <h2 className="font-serif text-2xl text-ink">{m.reviewTitle}</h2>
        <p className="text-base leading-relaxed text-sage">
          {review
            ? fmt(m.reviewed, { name: review.by, date: readableDay(review.on, LOCALE_INFO[locale].intl) })
            : m.notReviewed}{" "}
          {withParts(m.method, {
            link: (
              <Link href="/method" className={LINK}>
                {all.common.footer.method + inEnglish}
              </Link>
            ),
          })}
        </p>
      </section>

      <section className="mt-10 space-y-3">
        <h2 className="font-serif text-2xl text-ink">{m.runTitle}</h2>
        <p className="text-base leading-relaxed text-sage">
          {operator ? fmt(m.runBy.named, { name: operator }) : m.runBy.nobody} {m.code}{" "}
          {donate ? m.paidBy.gifts : m.paidBy.own}
        </p>
        {donate ? (
          <p>
            <Link href={localePath(locale, "/donate")} className="btn-primary">
              {all.donatePage.title}
            </Link>
          </p>
        ) : null}
      </section>
    </>
  );
}

/** What Mizan will never do, and how it is kept going without it. */
export default function IndependenceView({ locale }: { locale: Locale }) {
  return (
    <AboutFrame locale={locale} path={PATH}>
      {(l) => <Independence locale={l} />}
    </AboutFrame>
  );
}
