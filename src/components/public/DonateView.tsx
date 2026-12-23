import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AboutFrame from "@/components/AboutFrame";
import { LOCALE_INFO, languageAlternates, localePath, type Locale } from "@/i18n/config";
import { withParts } from "@/i18n/app/formats";
import { messagesFor } from "@/i18n/messages";
import { donateUrl } from "@/lib/donate";

const PATH = "/donate";

export function donateMetadata(locale: Locale): Metadata {
  const m = messagesFor(locale).donatePage;
  const url = localePath(locale, PATH);
  return {
    title: m.metaTitle,
    description: m.metaDescription,
    alternates: { canonical: url, languages: languageAlternates(PATH) },
    openGraph: { title: m.metaTitle, description: m.metaDescription, url, locale: LOCALE_INFO[locale].og },
  };
}

/** The page in one language. */
function Donate({ locale, url }: { locale: Locale; url: string }) {
  const all = messagesFor(locale);
  const m = all.donatePage;
  const to = (path: string) => localePath(locale, path);
  return (
    <>
      <p className="eyebrow">{m.eyebrow}</p>
      <h1 className="mt-2 font-serif text-h1 text-ink sm:text-h1-lg">{m.title}</h1>
      <p className="mt-4 text-base leading-relaxed text-sage">{m.lede}</p>

      <section className="mt-8 space-y-3">
        <h2 className="font-serif text-h2 text-ink">{m.paysTitle}</h2>
        <ul className="border-t border-mist">
          {m.pays.map((line) => (
            <li key={line} className="border-b border-mist py-3 text-base leading-relaxed text-ink">
              {line}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8 border-s-2 border-brass py-1 ps-4">
        <p className="text-base leading-relaxed text-ink">
          {withParts(m.notZakat, {
            link: (
              <Link href={to("/who-can-receive")} className="font-medium text-pine underline decoration-pine/40 underline-offset-4 hover:decoration-pine">
                {all.who.title}
              </Link>
            ),
          })}
        </p>
      </section>

      <p className="mt-8">
        <a href={url} className="btn-primary px-5" rel="noopener">
          {m.give}
        </a>
      </p>
      <p className="mt-3 text-sm text-sage">
        {withParts(m.noMoney, {
          link: (
            <Link href={to("/independence")} className="font-medium text-pine underline decoration-pine/40 underline-offset-4 hover:decoration-pine">
              {m.why}
            </Link>
          ),
        })}
      </p>
    </>
  );
}

/** Gifts to keep Mizan going, as sadaqah jariyah. Only once DONATE_URL is set. */
export default function DonateView({ locale }: { locale: Locale }) {
  const url = donateUrl();
  if (!url) notFound();
  return (
    <AboutFrame locale={locale} path={PATH}>
      {(l) => <Donate locale={l} url={url} />}
    </AboutFrame>
  );
}
