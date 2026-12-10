import Link from "next/link";
import { localePath, type Locale } from "@/i18n/config";
import { appMessagesFor } from "@/i18n/app";

/** Inside the app, the way to the public pages that the home page's footer would show. */
export default function AppFooter({ locale = "en" }: { locale?: Locale }) {
  const { nav } = appMessagesFor(locale);
  const links = [
    { href: localePath(locale, "/ask"), label: nav.questions },
    { href: "/method", label: nav.howItWorks },
    { href: "/privacy", label: nav.privacy },
    { href: "/terms", label: nav.terms },
  ];
  return (
    <footer className="mt-16 border-t border-mist pt-5 print:hidden">
      <nav aria-label={nav.about}>
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-sage">
          {links.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="hover:text-ink">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </footer>
  );
}
