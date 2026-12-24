import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import AppShell from "@/components/AppShell";
import { accountLocale } from "@/lib/account-locale";
import { getCurrentUser, getUserSettings } from "@/lib/session";
import type { Locale } from "@/i18n/config";

/** An about page that exists in every language, drawn in the one it is given. */
export type AboutPage = (locale: Locale) => React.ReactNode;

/**
 * The frame for the about pages: the app's own sidebar and tab bar for someone
 * signed in, so privacy and the method read as part of their ledger; the
 * public header and footer for everyone else.
 *
 * A page in every language comes as `AboutPage`, with its `path`. Inside the
 * app it reads in the account's language; a page in English only says it is
 * in English there. Under a language's prefix (/ar/independence) the page is
 * a public page, like every other page there.
 */
export default async function AboutFrame({
  children,
  locale = "en",
  path,
}: {
  children: React.ReactNode | AboutPage;
  /** The language of the address asked for. */
  locale?: Locale;
  /** The page's own path, when it is in every language, so the footer's languages lead to it. */
  path?: string;
}) {
  const translated = typeof children === "function";
  const draw = (l: Locale) => (typeof children === "function" ? children(l) : children);
  if (locale === "en") {
    const user = await getCurrentUser();
    if (user) {
      const settings = await getUserSettings(user.id);
      if (settings.setupComplete) {
        return (
          <AppShell user={user} settings={settings} english={!translated}>
            <article>{draw(await accountLocale(settings.locale))}</article>
          </AppShell>
        );
      }
    }
  }
  return (
    <div className="min-h-screen">
      <SiteHeader locale={locale} />
      <main className="mx-auto max-w-6xl px-gutter pb-20 pt-6 md:px-10 md:pt-10">
        {/* One column at the start of the header's frame, as on every public page. */}
        <div className="max-w-2xl">{draw(locale)}</div>
      </main>
      <SiteFooter locale={locale} path={translated ? path : undefined} />
    </div>
  );
}
