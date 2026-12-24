import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser, getUserSettings } from "@/lib/session";
import { accountLocale } from "@/lib/account-locale";
import { appMessagesFor } from "@/i18n/app";
import { localePath } from "@/i18n/config";
import LanguageFrame from "@/components/LanguageFrame";
import { AppText } from "@/components/AppText";
import SignOutButton from "@/components/SignOutButton";
import { LanguagePicker } from "@/components/AccountLanguage";
import TimezoneSync from "@/components/TimezoneSync";

// A private ledger is nobody's search result.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function SetupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/begin");

  const settings = await getUserSettings(user.id);
  if (settings.setupComplete) redirect("/dashboard");
  // Setup is in the language the account was made in.
  const locale = await accountLocale(settings.locale);

  return (
    <LanguageFrame locale={locale}>
      <AppText locale={locale} t={appMessagesFor(locale)}>
        {/* Like the guide: one screen tall at least, so each question's
            button sits at the foot of a phone's screen, under the thumb. */}
        <div className="flex min-h-[100dvh] flex-col bg-porcelain">
          <TimezoneSync saved={settings.timezone} />
          <header className="border-b border-mist pt-[env(safe-area-inset-top)]">
            <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-x-4 px-gutter py-1 md:px-10">
              <Link
                href={localePath(locale, "/")}
                className="inline-flex min-h-[44px] items-center font-serif text-[1.375rem] text-ink"
              >
                Mizan
              </Link>
              {/* At large text the language and signing out take a line each, at the end. */}
              <div className="-me-1 ms-auto flex max-w-full flex-wrap items-center justify-end gap-x-5">
                <LanguagePicker save />
                <SignOutButton
                  className="inline-flex min-h-[44px] items-center text-sm font-semibold text-sage hover:text-ink"
                  icon={false}
                />
              </div>
            </div>
          </header>
          <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-gutter pt-5 md:px-10 md:pb-12 md:pt-8">
            {children}
          </main>
        </div>
      </AppText>
    </LanguageFrame>
  );
}
