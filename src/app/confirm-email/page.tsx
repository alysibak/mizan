import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { peekToken } from "@/lib/one-time-tokens";
import { linkLocale } from "@/lib/account-locale";
import { getCurrentUser } from "@/lib/session";
import { appMessagesFor } from "@/i18n/app";
import LanguageFrame from "@/components/LanguageFrame";
import { AppText } from "@/components/AppText";
import { AccountTop } from "@/components/AccountLanguage";
import ConfirmEmailButton from "./ConfirmEmailButton";

type Props = { searchParams: Promise<{ token?: string }> };

/** Whose link it is, while it still works. */
const linkOwner = cache((token = "") => peekToken(token, "verify"));

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const locale = await linkLocale(await linkOwner((await searchParams).token));
  return {
    title: appMessagesFor(locale).confirmEmail.title,
    robots: { index: false, follow: false },
  };
}

export const dynamic = "force-dynamic";

/**
 * Where an emailed confirmation link lands. Opening it confirms nothing; the
 * button does (see `api/auth/verify-email`), so a mail scanner that opens the
 * link cannot confirm the address for someone else.
 */
export default async function ConfirmEmailPage({ searchParams }: Props) {
  const { token = "" } = await searchParams;
  const ownerId = await linkOwner(token);
  const live = Boolean(ownerId);
  const signedIn = Boolean(await getCurrentUser());
  const locale = await linkLocale(ownerId);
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
