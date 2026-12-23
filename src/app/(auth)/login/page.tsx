import type { Metadata } from "next";
import { Suspense } from "react";
import LoginForm from "@/components/LoginForm";
import DemoButton from "@/components/DemoButton";
import { demoEmail } from "@/lib/demo";
import { googleEnabled } from "@/lib/google";
import { accountLocale } from "@/lib/account-locale";
import { appMessagesFor } from "@/i18n/app";
import { AccountFrame } from "@/components/AccountLanguage";
import { QUIET_LINK } from "@/components/quiet-link";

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
    <AccountFrame>
      <h1 className="font-serif text-h1 text-ink md:text-h1-lg">{t.login.title}</h1>

      <Suspense fallback={<p className="mt-8 text-base text-sage">{t.login.loading}</p>}>
        <LoginForm google={googleEnabled()} />
      </Suspense>

      {/* A look around without an account: there, but quiet beside signing in. */}
      {hasDemo ? (
        <div className="mt-10 border-t border-mist pt-4">
          <DemoButton className={"text-label " + QUIET_LINK} />
        </div>
      ) : null}
    </AccountFrame>
  );
}
