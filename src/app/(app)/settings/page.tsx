import Link from "next/link";
import { getCurrentUser, getUserSettings } from "@/lib/session";
import SettingsForm from "@/components/SettingsForm";
import SignOutRow from "./SignOutRow";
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
import { LOCALE_INFO, localePath } from "@/i18n/config";
import { LanguageSettings } from "@/components/AccountLanguage";
import { IconGlobe, IconHourglass, IconKey } from "@/components/icons";
import { QUIET_LINK } from "@/components/quiet-link";
import { accountTitle } from "@/i18n/app/page-title";

export async function generateMetadata() {
  return accountTitle((t) => t.settings.title);
}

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
    <div>
      <h1 className="font-serif text-h1 text-ink md:text-h1-lg">{t.settings.title}</h1>
      {/* A link to /settings#part opens that part. */}
      <OpenFromHash />

      {/* A register of settings: each line says where it stands, and opens to change it. */}
      <div className="card mt-6 overflow-hidden md:mt-8">
        <SettingsGroup
          id="language"
          icon={<IconGlobe />}
          title={
            <>
              {t.settings.language}
              {/* Findable by someone who cannot read the language on screen. */}
              {locale === "en" ? null : (
                <span lang="en" className="ms-2 font-normal text-sage">
                  · Language
                </span>
              )}
            </>
          }
          now={LOCALE_INFO[locale].name}
        >
          <LanguageSettings save={!isDemoUser(user)} />
        </SettingsGroup>
      </div>

      <SettingsForm settings={{ ...settings, calendarTokenHash: null }} />

      <div className="card mt-6 divide-y divide-mist overflow-hidden">
        <SettingsGroup
          id="reminders"
          icon={<IconHourglass />}
          title={t.settings.reminders.title}
          now={t.settings.reminders.now}
        >
          <CalendarFeed enabled={Boolean(settings.calendarTokenHash)} />
          <DataBackup />
        </SettingsGroup>
        <SettingsGroup
          id="account"
          icon={<IconKey />}
          title={t.settings.account}
          now={<bdi dir="ltr" className="[overflow-wrap:anywhere]">{user.email}</bdi>}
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
        {/* On a phone, signing out ends the register; the sidebar has it from a tablet up. */}
        <SignOutRow />
      </div>

      {/* In English, How it works; the other languages have the sources page. */}
      <Link
        href={locale === "en" ? "/method" : localePath(locale, "/sources")}
        className={"mt-6 text-label " + QUIET_LINK}
      >
        {t.settings.methodLink}
      </Link>
    </div>
  );
}
