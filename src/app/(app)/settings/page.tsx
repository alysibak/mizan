import Link from "next/link";
import { getCurrentUser, getUserSettings } from "@/lib/session";
import SettingsForm from "@/components/SettingsForm";
import SignOutButton from "@/components/SignOutButton";
import DataBackup from "@/components/DataBackup";
import CalendarFeed from "@/components/CalendarFeed";
import AccountPanel from "@/components/AccountPanel";
import SettingsGroup from "@/components/SettingsGroup";
import OpenFromHash from "@/components/OpenFromHash";
import { emailEnabled } from "@/lib/email";
import { hasPassword } from "@/lib/api";
import { isDemoUser } from "@/lib/demo";
import { accountLocale } from "@/lib/account-locale";
import { appMessagesFor } from "@/i18n/app";
import { LOCALE_INFO } from "@/i18n/config";
import { InEnglish } from "@/components/AppText";
import { LanguageSettings } from "@/components/AccountLanguage";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ recovered?: string; email?: string; google?: string }>;
}) {
  const user = (await getCurrentUser())!;
  const { recovered, email, google } = await searchParams;
  // Back from a Google sign-in that took over an account whose email was
  // never confirmed: say what stopped working.
  const claimed = google === "claimed";
  const settings = await getUserSettings(user.id);
  const locale = await accountLocale(settings.locale);
  const t = appMessagesFor(locale);

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl text-ink">{t.settings.title}</h1>
      {/* A link to /settings#part opens that part. */}
      <OpenFromHash />

      <SettingsGroup
        id="language"
        title={
          <>
            {t.settings.language}
            {/* Findable by someone who cannot read the language on screen. */}
            {locale === "en" ? null : (
              <span lang="en" className="ms-3 font-sans text-base text-sage">
                Language
              </span>
            )}
          </>
        }
        now={LOCALE_INFO[locale].name}
      >
        <LanguageSettings save={!isDemoUser(user)} />
      </SettingsGroup>

      {/* Translated in a later step. */}
      <InEnglish>
        <div>
          <SettingsForm settings={{ ...settings, calendarTokenHash: null }} />
          <SettingsGroup
            id="reminders"
            title="Reminders and backup"
            now="Your calendar, and a copy of your figures"
          >
            <CalendarFeed enabled={Boolean(settings.calendarTokenHash)} />
            <DataBackup />
          </SettingsGroup>
          <SettingsGroup
            id="account"
            title="Account"
            now={user.email}
            // Back from a recovery code, an email link or a Google claim: what
            // happened is in here.
            open={Boolean(recovered || email || claimed)}
          >
            <AccountPanel
              email={user.email}
              hasPassword={hasPassword(user)}
              hasRecoveryCode={Boolean(user.recoveryCodeHash)}
              recovered={recovered === "1" || recovered === "2fa"}
              claimed={claimed}
              twoFactorTurnedOff={recovered === "2fa"}
              twoFactor={Boolean(user.totpSecret)}
              mail={
                emailEnabled()
                  ? {
                      verified: Boolean(user.emailVerifiedAt),
                      reminders: settings.emailReminders,
                      status:
                        email === "confirmed" || email === "expired"
                          ? email
                          : null,
                    }
                  : null
              }
            />
          </SettingsGroup>
        </div>
        <p className="text-base">
          <Link
            href="/method"
            className="inline-flex min-h-[44px] items-center text-pine hover:underline"
          >
            How Mizan works it out
          </Link>
        </p>
        <SignOutButton />
      </InEnglish>
    </div>
  );
}
