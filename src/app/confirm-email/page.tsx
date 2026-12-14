import type { Metadata } from "next";
import Link from "next/link";
import { peekToken } from "@/lib/one-time-tokens";
import { accountLocale } from "@/lib/account-locale";
import { getCurrentUser } from "@/lib/session";
import { appMessagesFor } from "@/i18n/app";
import LanguageFrame from "@/components/LanguageFrame";
import { AppText } from "@/components/AppText";
import { AccountTop } from "@/components/AccountLanguage";
import ConfirmEmailButton from "./ConfirmEmailButton";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: appMessagesFor(await accountLocale()).confirmEmail.title,
    robots: { index: false, follow: false },
  };
}

export const dynamic = "force-dynamic";

/**
 * Where an emailed confirmation link lands. Opening it confirms nothing; the
 * button does (see `api/auth/verify-email`), so a mail scanner that opens the
 * link cannot confirm the address for someone else.
 */
export default async function ConfirmEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token = "" } = await searchParams;
  const live = Boolean(await peekToken(token, "verify"));
  const signedIn = Boolean(await getCurrentUser());
  // In the language this device last read Mizan in, like signing in.
  const locale = await accountLocale();
  const t = appMessagesFor(locale);

  return (
    <LanguageFrame locale={locale}>
      <AppText locale={locale} t={t}>
        <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-10">
          <AccountTop />
          <h1 className="font-serif text-3xl text-ink">{t.confirmEmail.title}</h1>
          {live ? (
            <ConfirmEmailButton token={token} signedIn={signedIn} />
          ) : (
            <>
              <p className="mt-2 text-base text-sage">{t.confirmEmail.expired}</p>
              <p className="mt-6">
                <Link href="/settings#account" className="btn-primary">
                  {t.confirmEmail.toSettings}
                </Link>
              </p>
            </>
          )}
        </main>
      </AppText>
    </LanguageFrame>
  );
}
