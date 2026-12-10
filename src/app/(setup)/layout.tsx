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
        <main className="mx-auto flex min-h-[100dvh] max-w-lg flex-col px-6 py-8">
          <TimezoneSync saved={settings.timezone} />
          <div className="flex items-center justify-between gap-4">
            <Link href={localePath(locale, "/")} className="inline-flex min-h-[44px] items-center font-serif text-2xl text-ink">
              Mizan
            </Link>
            <div className="flex items-center gap-4">
              <LanguagePicker save />
              <SignOutButton
                className="inline-flex min-h-[44px] items-center text-sm text-sage hover:text-ink"
                icon={false}
              />
            </div>
          </div>
          <div className="mt-10 flex-1">{children}</div>
        </main>
      </AppText>
    </LanguageFrame>
  );
}
