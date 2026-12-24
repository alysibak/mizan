import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { assets, liabilities } from "@/db/schema";
import { getCurrentUser, getUserSettings } from "@/lib/session";
import { parseMadhhab } from "@/lib/madhhab";
import { daysSince } from "@/lib/updated";
import { calculateZakat } from "@/lib/zakat";
import { zakatInputFrom } from "@/lib/reckoning";
import { sumCents } from "@/lib/money";
import { byKind } from "@/components/own/kinds";
import UpdateFlow, { type UpdateItem } from "@/components/own/UpdateFlow";
import { accountTitle } from "@/i18n/app/page-title";

export async function generateMetadata() {
  return accountTitle((t) => t.home.own.update);
}

/**
 * Update your figures: every line of What I own, in the register's order,
 * one a screen, debts last.
 */
export default async function UpdatePage({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const { from } = await searchParams;
  const user = (await getCurrentUser())!;
  const settings = await getUserSettings(user.id);
  const [assetRows, liabilityRows] = await Promise.all([
    db.select().from(assets).where(eq(assets.userId, user.id)).orderBy(desc(assets.createdAt)),
    db.select().from(liabilities).where(eq(liabilities.userId, user.id)).orderBy(desc(liabilities.createdAt)),
  ]);
  if (assetRows.length + liabilityRows.length === 0) redirect("/assets");

  const now = new Date();
  const days = (stamp: string | null) => daysSince(stamp, settings.timezone, now);
  const items: UpdateItem[] = [
    ...byKind(assetRows).flatMap((g) =>
      g.items.map((r) => ({
        type: "asset" as const,
        days: days(r.updatedAt),
        id: r.id,
        category: r.category,
        label: r.label,
        amount: r.amount,
        grams: r.grams,
        purity: r.purity,
        metal: r.metal,
        foreignCurrency: r.foreignCurrency,
        foreignAmount: r.foreignAmount,
        fxRate: r.fxRate,
      })),
    ),
    ...liabilityRows.map((r) => ({
      type: "debt" as const,
      days: days(r.updatedAt),
      id: r.id,
      label: r.label,
      amount: r.amount,
      deductible: r.deductible,
    })),
  ];

  // What the figures come to now, so What I own can say afterwards how they changed.
  const before = {
    own: sumCents(assetRows.map((r) => r.amount)),
    due: calculateZakat(zakatInputFrom(settings, assetRows, liabilityRows)).zakatDue,
  };

  return (
    <UpdateFlow
      items={items}
      currency={settings.currency}
      madhhab={parseMadhhab(settings.madhhab)}
      prices={{ goldPricePerGram: settings.goldPricePerGram, silverPricePerGram: settings.silverPricePerGram }}
      // Only this one way back is honoured: the address cannot send anyone elsewhere.
      from={from === "close" ? "close" : undefined}
      before={before}
    />
  );
}
