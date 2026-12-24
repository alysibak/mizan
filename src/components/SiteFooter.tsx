import Link from "next/link";
import { LOCALES, LOCALE_INFO, localePath, type Locale } from "@/i18n/config";
import { messagesFor } from "@/i18n/messages";
import { donateUrl } from "@/lib/donate";

/** Each link a full finger's height on a phone, closer set from 640px. */
const TAP = "inline-flex min-h-[44px] items-center py-1 leading-snug sm:min-h-[36px]";

/**
 * Footer for the public pages. `path` is the page's own path when it exists
 * in every language, so the language links lead to the same page; otherwise
 * they lead to each language's home page.
 */
export default function SiteFooter({
  locale = "en",
  path = "/",
}: {
  locale?: Locale;
  path?: string;
}) {
  const all = messagesFor(locale);
  const { footer, inEnglish } = all.common;
  // A few doors, not a site map: everything else is in the Menu.
  const zakat = [
    { href: localePath(locale, "/guide"), label: all.landing.choose.start },
    { href: localePath(locale, "/ask"), label: all.ask.nav },
    { href: localePath(locale, "/who-can-receive"), label: all.who.nav },
    { href: localePath(locale, "/zakat-al-fitr"), label: footer.fitr },
  ];
  const about = [
    { href: localePath(locale, "/sources"), label: all.sources.nav },
    { href: localePath(locale, "/phone"), label: all.phone.nav },
    { href: localePath(locale, "/poster"), label: all.poster.nav },
    { href: "/method", label: footer.method + inEnglish },
    { href: "/privacy", label: footer.privacy + inEnglish },
    { href: "/terms", label: footer.terms + inEnglish },
    { href: localePath(locale, "/independence"), label: footer.independence },
    // Only once there is somewhere to give (DONATE_URL).
    ...(donateUrl() ? [{ href: localePath(locale, "/donate"), label: footer.donate }] : []),
    { href: localePath(locale, "/report"), label: all.common.report.nav },
  ];
  return (
    <footer className="relative z-10 border-t border-mist pb-12 pt-10 text-sm print:hidden">
      {/* The same frame as the header, so the two edges line up. */}
      <div className="mx-auto grid max-w-6xl gap-8 px-gutter sm:grid-cols-2 md:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))] md:px-10">
        <div className="max-w-sm sm:col-span-2 md:col-span-1">
          <p className="font-serif text-[1.25rem] leading-7 text-ink">Mizan</p>
          <p className="mt-2 text-xs leading-relaxed text-sage">
            {footer.disclaimer}
          </p>
        </div>
        <LinkColumn title={footer.toolsHeading} links={zakat} />
        <LinkColumn title={footer.aboutHeading} links={about} />
        <nav aria-label={footer.languages}>
          <p className="eyebrow mb-1 text-sage">{footer.languages}</p>
          <ul className="grid grid-cols-2 gap-x-6 md:grid-cols-1">
            {LOCALES.map((l) => (
              <li key={l}>
                <Link
                  href={localePath(l, path)}
                  hrefLang={l}
                  lang={l}
                  aria-current={l === locale ? "true" : undefined}
                  className={
                    TAP + (l === locale ? " font-semibold text-ink" : " text-sage hover:text-ink")
                  }
                >
                  {LOCALE_INFO[l].name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}

function LinkColumn({
  title,
  links,
}: {
  title: string;
  links: { href: string; label: string }[];
}) {
  return (
    <nav aria-label={title}>
      <p className="eyebrow mb-1 text-sage">{title}</p>
      {/* Two to a row on a phone, where the footer is one long column (one at large text). */}
      <ul className="fit-grid [--fit-gap:1.5rem] sm:grid-cols-1">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className={TAP + " text-sage hover:text-ink"}>
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
