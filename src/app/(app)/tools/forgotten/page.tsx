import { eq } from "drizzle-orm";
import { db } from "@/db";
import { assets, liabilities } from "@/db/schema";
import { getCurrentUser, getUserSettings } from "@/lib/session";
import { isDemoUser } from "@/lib/demo";
import { staleDays } from "@/lib/updated";
import ForgottenWealthTool from "@/components/ForgottenWealthTool";
import { accountTitle } from "@/i18n/app/page-title";

export async function generateMetadata() {
  return accountTitle((t) => t.closeYear.steps.forgotten);
}

export default async function ForgottenPage() {
  const user = (await getCurrentUser())!;
  const settings = await getUserSettings(user.id);
  const [assetRows, debtRows] = await Promise.all([
    db.select({ updatedAt: assets.updatedAt }).from(assets).where(eq(assets.userId, user.id)),
    db.select({ updatedAt: liabilities.updatedAt }).from(liabilities).where(eq(liabilities.userId, user.id)),
  ]);
  // Old figures make an old zakat: before anything forgotten, bring them up to date (not in the read-only demo).
  const oldFor = isDemoUser(user) ? null : staleDays([...assetRows, ...debtRows].map((r) => r.updatedAt), settings.timezone);
  return <ForgottenWealthTool staleDays={oldFor} />;
}
