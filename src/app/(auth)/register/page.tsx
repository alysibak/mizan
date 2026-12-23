import type { Metadata } from "next";
import Link from "next/link";
import RegisterForm from "@/components/RegisterForm";
import GoogleButton from "@/components/GoogleButton";
import { googleEnabled } from "@/lib/google";
import { accountLocale } from "@/lib/account-locale";
import { appMessagesFor } from "@/i18n/app";
import { AccountFrame } from "@/components/AccountLanguage";
import DoneNote from "@/components/DoneNote";
import { QUIET_LINK } from "@/components/quiet-link";

export async function generateMetadata(): Promise<Metadata> {
  const t = appMessagesFor(await accountLocale());
  return {
    title: t.register.metaTitle,
    description:
      "Open a private zakat ledger: track holdings, the hawl, and your giving. Free, with no ads and no bank linking.",
    alternates: { canonical: "/register" },
  };
}

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string }>;
}) {
  const { from } = await searchParams;
  const google = googleEnabled();
  const t = appMessagesFor(await accountLocale());
  return (
    <AccountFrame>
      <h1 className="font-serif text-h1 text-ink md:text-h1-lg">{t.register.title}</h1>
      <p className="mt-2 text-base text-sage">{t.register.private}</p>
      {from === "calculator" ? (
        <DoneNote live={false} className="mt-4">
          {t.register.fromCalculator}
        </DoneNote>
      ) : null}
      {google ? (
        <>
          <div className="mt-8">
            <GoogleButton label={t.login.google} />
          </div>
          {/* The one-tap way is the obvious one; the form waits, folded, under it. */}
          <details className="group mt-4">
            <summary
              className={
                "cursor-pointer list-none gap-1.5 text-label [&::-webkit-details-marker]:hidden " + QUIET_LINK
              }
            >
              {t.register.useEmail}
            </summary>
            <RegisterForm afterGoogle />
          </details>
          <p className="mt-8 text-base text-sage">
            {t.register.already}{" "}
            <Link href="/login" className={QUIET_LINK}>
              {t.register.signIn}
            </Link>
          </p>
        </>
      ) : (
        <RegisterForm />
      )}
    </AccountFrame>
  );
}
