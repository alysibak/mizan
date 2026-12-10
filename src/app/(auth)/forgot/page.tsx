import type { Metadata } from "next";
import { emailEnabled } from "@/lib/email";
import { accountLocale } from "@/lib/account-locale";
import { appMessagesFor } from "@/i18n/app";
import ForgotForm from "./ForgotForm";

export async function generateMetadata(): Promise<Metadata> {
  return { title: appMessagesFor(await accountLocale()).forgot.title };
}

export default function ForgotPage() {
  return <ForgotForm emailLinks={emailEnabled()} />;
}
