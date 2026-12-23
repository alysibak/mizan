import { getCurrentUser, getUserSettings } from "@/lib/session";
import { accountText } from "@/lib/account-locale";
import { parseMadhhab } from "@/lib/madhhab";
import AssetImport from "@/components/AssetImport";
import BackLink from "@/components/BackLink";
import { accountTitle } from "@/i18n/app/page-title";

export async function generateMetadata() {
  return accountTitle((t) => t.importSheet.title);
}

/** Adding many holdings at once, from a spreadsheet. */
export default async function ImportPage() {
  const user = (await getCurrentUser())!;
  const settings = await getUserSettings(user.id);
  const { t } = await accountText(settings.locale);
  return (
    <div>
      <BackLink href="/assets">{t.assets.title}</BackLink>
      <h1 className="mt-3 font-serif text-h1 text-ink md:text-h1-lg">{t.importSheet.title}</h1>
      <div className="mt-4">
        <AssetImport currency={settings.currency} madhhab={parseMadhhab(settings.madhhab)} />
      </div>
    </div>
  );
}
