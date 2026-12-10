import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { deviceLocale } from "@/lib/account-locale";
import { appMessagesFor } from "@/i18n/app";
import LanguageFrame from "@/components/LanguageFrame";
import { AppText } from "@/components/AppText";

/** Signing in and up: in the language this device last read Mizan in. */
export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");
  const locale = (await deviceLocale()) ?? "en";
  return (
    <LanguageFrame locale={locale}>
      <AppText locale={locale} t={appMessagesFor(locale)}>
        {children}
      </AppText>
    </LanguageFrame>
  );
}
