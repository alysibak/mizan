import type { Metadata } from "next";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { peekToken } from "@/lib/one-time-tokens";
import { accountLocale } from "@/lib/account-locale";
import { appMessagesFor } from "@/i18n/app";
import LanguageFrame from "@/components/LanguageFrame";
import { AppText } from "@/components/AppText";
import ResetForm from "./ResetForm";
import { AccountTop } from "@/components/AccountLanguage";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: appMessagesFor(await accountLocale()).reset.title,
    robots: { index: false, follow: false },
  };
}

export const dynamic = "force-dynamic";

/** Where an emailed reset link lands. The link is only used up on submit. */
export default async function ResetPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token = "" } = await searchParams;
  const userId = await peekToken(token, "reset");
  const [owner] = userId
    ? await db
        .select({ totpSecret: users.totpSecret })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1)
    : [];
  const live = Boolean(owner);
  const twoStep = Boolean(owner?.totpSecret);
  // In the language this device last read Mizan in, like signing in.
  const locale = await accountLocale();
  const t = appMessagesFor(locale);

  return (
    <LanguageFrame locale={locale}>
      <AppText locale={locale} t={t}>
        <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-10">
          <AccountTop />
          <h1 className="font-serif text-3xl text-ink">{t.reset.title}</h1>
          {live ? (
            <>
              <p className="mt-2 text-sm text-sage">
                {twoStep ? t.reset.twoStep : t.reset.oneStep}
              </p>
              <ResetForm token={token} />
            </>
          ) : (
            <>
              <p className="mt-2 text-sm text-sage">{t.reset.expired}</p>
              <p className="mt-6">
                <Link href="/forgot" className="btn-primary">
                  {t.reset.askNew}
                </Link>
              </p>
            </>
          )}
        </main>
      </AppText>
    </LanguageFrame>
  );
}
