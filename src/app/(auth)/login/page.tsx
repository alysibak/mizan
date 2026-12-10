import type { Metadata } from "next";
import { Suspense } from "react";
import LoginForm from "@/components/LoginForm";
import DemoButton from "@/components/DemoButton";
import { demoEmail } from "@/lib/demo";
import { googleEnabled } from "@/lib/google";
import { accountLocale } from "@/lib/account-locale";
import { appMessagesFor } from "@/i18n/app";
import { AccountTop } from "@/components/AccountLanguage";

export async function generateMetadata(): Promise<Metadata> {
  const t = appMessagesFor(await accountLocale());
  return {
    title: t.login.metaTitle,
    description: "Sign in to your Mizan zakat ledger.",
    alternates: { canonical: "/login" },
  };
}

export default async function LoginPage() {
  const t = appMessagesFor(await accountLocale());
  const hasDemo = Boolean(demoEmail());
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-10">
      <AccountTop />
      <h1 className="font-serif text-3xl text-ink">{t.login.title}</h1>

      <Suspense fallback={<p className="mt-8 text-sm text-sage">{t.login.loading}</p>}>
        <LoginForm google={googleEnabled()} />
      </Suspense>

      {hasDemo ? (
        <div className="mt-8 border-t border-mist pt-6">
          <DemoButton />
        </div>
      ) : null}
    </main>
  );
}
