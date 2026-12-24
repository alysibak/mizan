import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { assets, liabilities } from "@/db/schema";
import { getCurrentUser, getUserSettings, pageUser } from "@/lib/session";
import { accountText } from "@/lib/account-locale";
import { parseMadhhab } from "@/lib/madhhab";
import { daysSince } from "@/lib/updated";
import { fmt } from "@/i18n/config";
import { categoryWords } from "@/i18n/app/formats";
import BackLink from "@/components/BackLink";
import RemoveButton from "@/components/RemoveButton";
import { updatedNote } from "@/components/own/Register";
import { EditAsset, EditDebt } from "@/components/own/EditHolding";
import type { Metadata } from "next";
import { accountTitle } from "@/i18n/app/page-title";

/** Named by the line itself: "Savings account · What I own". */
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return {};
  const [asset] = await db
    .select({ label: assets.label })
    .from(assets)
    .where(and(eq(assets.id, id), eq(assets.userId, user.id)))
    .limit(1);
  const [debt] = asset
    ? []
    : await db
        .select({ label: liabilities.label })
        .from(liabilities)
        .where(and(eq(liabilities.id, id), eq(liabilities.userId, user.id)))
        .limit(1);
  const label = (asset ?? debt)?.label;
  return accountTitle((t) => (label ? `${label} · ${t.nav.assets}` : t.nav.assets));
}

/**
 * One line of What I own on its own page: a holding or a debt, to change or
 * remove. Its own address means the phone's back gesture, a refresh and a
 * shared tab all land on it, and the page that opens is read out by name.
 */
export default async function HoldingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await pageUser();
  const settings = await getUserSettings(user.id);
  const { t, intl } = await accountText(settings.locale);
  const a = t.assets;
  const madhhab = parseMadhhab(settings.madhhab);

  const [asset] = await db
    .select()
    .from(assets)
    .where(and(eq(assets.id, id), eq(assets.userId, user.id)))
    .limit(1);
  const [debt] = asset
    ? []
    : await db
        .select()
        .from(liabilities)
        .where(and(eq(liabilities.id, id), eq(liabilities.userId, user.id)))
        .limit(1);
  if (!asset && !debt) notFound();

  const line = (asset ?? debt)!;
  const updated = updatedNote(daysSince(line.updatedAt, settings.timezone), t, intl);
  const kind = asset ? categoryWords(t, asset.category, madhhab).label : t.home.own.debts;

  return (
    <div>
      <BackLink href="/assets">{a.title}</BackLink>
      <h1 className="mt-3 break-words font-serif text-h1 text-ink md:text-h1-lg">
        <bdi>{line.label}</bdi>
      </h1>
      <p className="mt-1 text-label text-sage">
        {kind}
        {updated ? ` · ${updated}` : null}
      </p>

      <div className="mt-6">
        {asset ? (
          <EditAsset
            asset={asset}
            currency={settings.currency}
            madhhab={madhhab}
            prices={{ goldPricePerGram: settings.goldPricePerGram, silverPricePerGram: settings.silverPricePerGram }}
          />
        ) : (
          <EditDebt debt={debt!} />
        )}
      </div>

      <div className="mt-12 border-t border-mist pt-6">
        <RemoveButton
          url={asset ? `/api/assets/${id}` : `/api/liabilities/${id}`}
          question={fmt(asset ? a.removeAsset : a.removeDebt, { label: line.label })}
          label={fmt(a.remove, { label: line.label })}
          failed={fmt(a.couldNotRemove, { label: line.label })}
          then="/assets?done=removed"
        />
      </div>
    </div>
  );
}
