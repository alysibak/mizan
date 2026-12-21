import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { assets, liabilities } from "@/db/schema";
import { getCurrentUser, getUserSettings } from "@/lib/session";
import { accountText, ledgerLabels } from "@/lib/account-locale";
import { isDemoUser } from "@/lib/demo";
import { parseMadhhab } from "@/lib/madhhab";
import { CATEGORIES } from "@/lib/categories";
import { haveText } from "@/lib/have-kinds";
import { messagesFor } from "@/i18n/messages";
import AssetManager from "@/components/AssetManager";
import FromThisPhone from "@/components/FromThisPhone";

export default async function AssetsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; label?: string }>;
}) {
  const user = (await getCurrentUser())!;
  const settings = await getUserSettings(user.id);
  const { locale, t } = await accountText(settings.locale);
  const params = await searchParams;
  const initialCategory =
    params.category && Object.hasOwn(CATEGORIES, params.category)
      ? params.category
      : undefined;
  const initialLabel = params.label?.trim().slice(0, 120) || undefined;

  const [assetRows, liabilityRows] = await Promise.all([
    db.select().from(assets).where(eq(assets.userId, user.id)).orderBy(desc(assets.createdAt)),
    db.select().from(liabilities).where(eq(liabilities.userId, user.id)).orderBy(desc(liabilities.createdAt)),
  ]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-serif text-3xl text-ink">{t.assets.title}</h1>
        <p className="mt-2 text-base text-sage">{t.assets.intro}</p>
      </header>

      {isDemoUser(user) ? null : <FromThisPhone currency={settings.currency} labels={ledgerLabels(locale)} />}

      <AssetManager
        key={`${initialCategory ?? "default"}-${initialLabel ?? ""}`}
        assets={assetRows}
        liabilities={liabilityRows}
        currency={settings.currency}
        madhhab={parseMadhhab(settings.madhhab)}
        goldPricePerGram={settings.goldPricePerGram}
        silverPricePerGram={settings.silverPricePerGram}
        initialCategory={initialCategory}
        initialLabel={initialLabel}
        have={haveText(messagesFor(locale))}
      />
    </div>
  );
}
