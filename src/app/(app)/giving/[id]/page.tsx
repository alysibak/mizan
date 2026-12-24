import { notFound } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { givingRecords } from "@/db/schema";
import { getCurrentUser, getUserSettings, pageUser } from "@/lib/session";
import { formatMoney } from "@/lib/money";
import { parseGivingType } from "@/lib/giving";
import { accountText } from "@/lib/account-locale";
import { fmt } from "@/i18n/config";
import BackLink from "@/components/BackLink";
import RemoveButton from "@/components/RemoveButton";
import GiftForm from "@/components/give/GiftForm";
import type { Metadata } from "next";
import { accountTitle } from "@/i18n/app/page-title";

/** Named as its heading is, by who it went to or else its kind: "Masjid · What you gave". */
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return {};
  const [gift] = await db
    .select({ recipient: givingRecords.recipient, type: givingRecords.type })
    .from(givingRecords)
    .where(and(eq(givingRecords.id, id), eq(givingRecords.userId, user.id)))
    .limit(1);
  return accountTitle((t) => {
    if (!gift) return t.give.title;
    const name = gift.recipient || t.give.types[parseGivingType(gift.type) ?? "sadaqah"];
    return `${name} · ${t.give.title}`;
  });
}

/**
 * One gift on its own page: change any of it, or remove it, away from Save.
 * Named by who it went to, or else by its kind.
 */
export default async function GiftPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await pageUser();
  const settings = await getUserSettings(user.id);
  const { t, intl } = await accountText(settings.locale);
  const g = t.give;
  const rows = await db
    .select()
    .from(givingRecords)
    .where(eq(givingRecords.userId, user.id))
    .orderBy(desc(givingRecords.date), desc(givingRecords.createdAt));
  const gift = rows.find((r) => r.id === id);
  if (!gift) notFound();
  const recipients = [...new Set(rows.map((r) => r.recipient).filter((x): x is string => Boolean(x)))];
  const amount = formatMoney(gift.amount, settings.currency, intl);
  return (
    <div>
      <BackLink href="/giving">{g.title}</BackLink>
      <h1 className="mt-3 break-words font-serif text-h1 text-ink md:text-h1-lg">
        <bdi>{gift.recipient || g.types[parseGivingType(gift.type) ?? "sadaqah"]}</bdi>
      </h1>
      <div className="mt-6">
        <GiftForm gift={gift} currency={settings.currency} recipients={recipients} />
      </div>
      <div className="mt-12 border-t border-mist pt-6">
        <RemoveButton
          url={`/api/giving/${gift.id}`}
          question={fmt(g.removeConfirm, { amount })}
          label={g.remove}
          failed={g.couldNotRemove}
          then="/giving?done=removed"
        />
      </div>
    </div>
  );
}
