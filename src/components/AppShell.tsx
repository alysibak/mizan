import type { Settings, User } from "@/db/schema";
import { adminToConfirm, isAdmin } from "@/lib/admin";
import { isDemoUser } from "@/lib/demo";
import DemoBanner from "@/components/DemoBanner";
import TimezoneSync from "@/components/TimezoneSync";
import Nav from "@/components/Nav";
import MobileHeader from "@/components/MobileHeader";
import MobileTabBar from "@/components/MobileTabBar";
import AppFooter from "@/components/AppFooter";
import type { MenuProps } from "@/components/SiteMenu";
import { siteDirectory } from "@/lib/site-directory";
import { accountLocale } from "@/lib/account-locale";
import { messagesFor } from "@/i18n/messages";
import { appMessagesFor } from "@/i18n/app";
import { localePath } from "@/i18n/config";
import LanguageFrame from "@/components/LanguageFrame";
import { AppText, InEnglish } from "@/components/AppText";

/**
 * The signed-in frame: sidebar, phone header and tab bar, in the account's
 * language. The app's own pages sit in it, and so do the about pages when a
 * signed-in person opens them. Privacy, terms and the method are in English
 * only, so `english` marks them as such; independence and gifts are drawn in
 * the account's language (see AboutFrame).
 */
export default async function AppShell({
  user,
  settings,
  english = false,
  children,
}: {
  user: User;
  settings: Settings;
  english?: boolean;
  children: React.ReactNode;
}) {
  // An admin address still to confirm sees the link too: its pages say how.
  const admin = isAdmin(user) || adminToConfirm(user);
  const demo = isDemoUser(user);
  const locale = await accountLocale(settings.locale);
  // The whole of Mizan stays one tap away once signed in, through the same
  // Menu the public pages have.
  const m = messagesFor(locale);
  const menu: MenuProps = {
    labels: { open: m.common.menu.open, close: m.common.menu.close },
    groups: siteDirectory(locale, { account: true }),
    search: { action: localePath(locale, "/ask"), label: m.ask.searchLabel, placeholder: m.ask.placeholder, button: m.ask.nav },
    largerText: m.common.largerText,
    report: { href: "/report", label: m.common.report.nav },
  };

  return (
    <LanguageFrame locale={locale}>
      <AppText locale={locale} t={appMessagesFor(locale)}>
        <div className="md:flex">
          {/* The shared demo is read-only, time zone included. */}
          {demo ? null : <TimezoneSync saved={settings.timezone} />}
          <div className="print:hidden">
            <Nav name={user.name} isAdmin={admin} menu={menu} />
          </div>
          <div className="flex min-h-[100dvh] w-full flex-col">
            <div className="print:hidden">
              <MobileHeader isAdmin={admin} menu={menu} />
            </div>
            <main className="flex-1 px-gutter pb-28 pt-5 md:px-8 md:pb-12 md:pt-8 lg:px-12 print:p-0">
              {/* One column for reading. A page that lays out side by side on
                  a wide screen (the home's register) marks itself data-wide. */}
              <div className="mx-auto max-w-3xl has-[[data-wide]]:max-w-5xl">
                {demo ? <DemoBanner /> : null}
                {english ? <InEnglish>{children}</InEnglish> : children}
                <AppFooter locale={locale} />
              </div>
            </main>
            <div className="print:hidden">
              <MobileTabBar />
            </div>
          </div>
        </div>
      </AppText>
    </LanguageFrame>
  );
}
