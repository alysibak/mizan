import type { Metadata } from "next";
import Link from "next/link";
import RegisterForm from "@/components/RegisterForm";
import GoogleButton from "@/components/GoogleButton";
import { googleEnabled } from "@/lib/google";
import { accountLocale } from "@/lib/account-locale";
import { appMessagesFor } from "@/i18n/app";
import { AccountTop } from "@/components/AccountLanguage";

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
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-10">
      <AccountTop />
      <h1 className="font-serif text-3xl text-ink">{t.register.title}</h1>
      <p className="mt-2 text-sm text-sage">{t.register.private}</p>
      {from === "calculator" ? (
        <p className="mt-4 border border-pine/30 bg-pine/5 px-3 py-2 text-sm text-ink">
          {t.register.fromCalculator}
        </p>
      ) : null}
      {google ? (
        <>
          <div className="mt-8">
            <GoogleButton label={t.login.google} />
          </div>
          <details className="mt-4">
            <summary className="text-base font-medium text-pine">{t.register.useEmail}</summary>
            <RegisterForm afterGoogle />
          </details>
          <p className="mt-6 text-sm text-sage">
            {t.register.already}{" "}
            <Link href="/login" className="text-pine underline-offset-2 hover:underline">
              {t.register.signIn}
            </Link>
          </p>
        </>
      ) : (
        <RegisterForm />
      )}
    </main>
  );
}
