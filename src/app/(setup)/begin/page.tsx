import type { Metadata } from "next";
import { getCurrentUser, getUserSettings } from "@/lib/session";
import { accountLocale } from "@/lib/account-locale";
import { appMessagesFor } from "@/i18n/app";
import { messagesFor } from "@/i18n/messages";
import type { CalcFieldKey } from "@/lib/calculator";
import type { AccountKey } from "@/lib/accounts";
import { haveText } from "@/lib/have-kinds";
import BeginWizard from "@/components/BeginWizard";

export async function generateMetadata(): Promise<Metadata> {
  const user = (await getCurrentUser())!;
  const settings = await getUserSettings(user.id);
  return { title: appMessagesFor(await accountLocale(settings.locale)).begin.metaTitle };
}

export default async function BeginPage() {
  const user = (await getCurrentUser())!;
  const settings = await getUserSettings(user.id);
  const locale = await accountLocale(settings.locale);
  const words = messagesFor(locale);
  // The calculator's figures come in named as the calculator named them.
  const fields = Object.fromEntries(
    Object.entries(words.calc.fields).map(([key, field]) => [key, field.label]),
  ) as Partial<Record<CalcFieldKey, string>>;
  const accounts = Object.fromEntries(
    Object.entries(words.calc.accounts.kinds).map(([key, kind]) => [key, kind.label]),
  ) as Partial<Record<AccountKey, string>>;

  return (
    <BeginWizard
      name={user.name.split(" ")[0] || user.name}
      settings={{ ...settings, calendarTokenHash: null }}
      labels={{ fields, accounts, debts: appMessagesFor(locale).begin.debtsNow }}
      // "What do you have?" and the zakat day, in the guide's and My zakat's words.
      have={haveText(words)}
      day={{
        title: words.my.day.choose,
        body: words.my.day.body,
        today: words.guide.result.dayToday,
        nextOn: words.my.day.nextOn,
        other: words.my.day.other,
      }}
    />
  );
}
