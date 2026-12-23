import { getCurrentUser, getUserSettings } from "@/lib/session";
import { parseMadhhab } from "@/lib/madhhab";
import { haveText } from "@/lib/have-kinds";
import { messagesFor } from "@/i18n/messages";
import { accountLocale } from "@/lib/account-locale";
import AddFlow from "@/components/own/AddFlow";
import { accountTitle } from "@/i18n/app/page-title";

export async function generateMetadata() {
  return accountTitle((t) => t.titles.add);
}

/** Adding to What I own: what it is, then its details. */
export default async function AddPage() {
  const user = (await getCurrentUser())!;
  const settings = await getUserSettings(user.id);
  const locale = await accountLocale(settings.locale);
  return (
    <AddFlow
      currency={settings.currency}
      madhhab={parseMadhhab(settings.madhhab)}
      prices={{ goldPricePerGram: settings.goldPricePerGram, silverPricePerGram: settings.silverPricePerGram }}
      have={haveText(messagesFor(locale))}
    />
  );
}
