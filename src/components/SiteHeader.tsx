import Link from "next/link";
import AccountLinks from "@/components/AccountLinks";
import LanguageMenu from "@/components/LanguageMenu";
import RememberLanguage from "@/components/RememberLanguage";
import MyZakatChip from "@/components/MyZakatChip";
import LanguageSuggestion, { type SuggestionTexts } from "@/components/LanguageSuggestion";
import SiteMenu from "@/components/SiteMenu";
import ZakatDayNotice from "@/components/ZakatDayNotice";
import { siteDirectory } from "@/lib/site-directory";
import { LOCALES, localePath, type Locale } from "@/i18n/config";
import { messagesFor } from "@/i18n/messages";

/** "Read this page in …" and "Not now", in each language, for the suggestion line. */
function suggestionTexts(): SuggestionTexts {
  return Object.fromEntries(
    LOCALES.map((l) => {
      const { readHere, notNow } = messagesFor(l).common;
      return [l, { readHere, notNow }];
    }),
  ) as SuggestionTexts;
}

/**
 * Header for the public pages: the name, the Menu, the language and the
 * account, on one row. Everything else Mizan does is in the Menu, so a
 * phone shows no second row of links. "My zakat" joins the row once this
 * phone has kept something; on a phone it takes the place of "Sign in",
 * which is then in the Menu, and the language is its globe.
 */
export default function SiteHeader({ locale = "en" }: { locale?: Locale }) {
  const all = messagesFor(locale);
  const { nav, language, largerText, menu } = all.common;
  return (
    <>
      {/* An offer for the screen, never for paper: the poster and the worksheet print without it. */}
      <div className="print:hidden">
        <LanguageSuggestion locale={locale} texts={suggestionTexts()} />
      </div>
      {/* Other languages are remembered by their layout; signing in then stays in English. */}
      {locale === "en" ? <RememberLanguage locale="en" onlyTranslated /> : null}
      <ZakatDayNotice locale={locale} words={all.my.notice} />
      {/* The top bar stays in view while reading, so the menu is always one tap away. */}
      <header className="sticky top-0 z-30 border-b border-mist bg-porcelain print:hidden">
        {/* One row. With little room (a small phone, large text), Sign in and My zakat step into the Menu,
            which has both, then the Menu keeps only its pictogram; past that the links wrap under the
            wordmark rather than run off the side. The room is measured in rem, so text size counts. */}
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 px-gutter py-2 [container-type:inline-size] md:px-10 md:py-3">
          <Link
            href={localePath(locale, "/")}
            className="inline-flex min-h-[44px] items-center font-serif text-[1.625rem] tracking-tight text-ink [@container(max-width:13rem)]:text-[1.375rem]"
          >
            Mizan
          </Link>
          <div className="ms-auto flex min-w-0 flex-wrap items-center justify-end gap-1 text-sm sm:gap-3">
            <MyZakatChip href={localePath(locale, "/my")} label={all.my.nav} />
            {/* Everything Mizan does, one tap away on every page. */}
            <SiteMenu
              labels={{ open: menu.open, close: menu.close }}
              groups={siteDirectory(locale)}
              search={{
                action: localePath(locale, "/ask"),
                label: all.ask.searchLabel,
                placeholder: all.ask.placeholder,
                button: all.ask.nav,
              }}
              largerText={largerText}
              report={{ href: localePath(locale, "/report"), label: all.common.report.nav }}
              account={{ signIn: nav.signIn, register: nav.openLedger }}
            />
            <LanguageMenu locale={locale} label={language} />
            <AccountLinks
              signIn={nav.signIn}
              openLedger={nav.openLedger}
              yourLedger={nav.yourLedger}
            />
          </div>
        </div>
      </header>
    </>
  );
}
