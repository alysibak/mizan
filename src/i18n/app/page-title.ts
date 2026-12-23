import type { Metadata } from "next";
import { getCurrentUser, getUserSettings } from "@/lib/session";
import { accountText } from "@/lib/account-locale";
import type { AppMessages } from "@/i18n/app/en";

/**
 * A signed-in page's title in the account's language: the browser tab reads
 * "Settings · Mizan", and a screen reader announces it on arriving, so every
 * page says where you are. Server-side only.
 */
export async function accountTitle(pick: (t: AppMessages) => string | null | undefined): Promise<Metadata> {
  const user = await getCurrentUser();
  if (!user) return {};
  const settings = await getUserSettings(user.id);
  const { t } = await accountText(settings.locale);
  const title = pick(t);
  return title ? { title } : {};
}
