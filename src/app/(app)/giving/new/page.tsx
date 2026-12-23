import { getCurrentUser } from "@/lib/session";
import { loadReckoning } from "@/lib/reckoning";
import { toCents } from "@/lib/money";
import { parseGivingType } from "@/lib/giving";
import { parseAsnaf } from "@/lib/asnaf";
import { accountText } from "@/lib/account-locale";
import BackLink from "@/components/BackLink";
import GiftForm from "@/components/give/GiftForm";
import { accountTitle } from "@/i18n/app/page-title";

function parseAmount(value?: string): number | undefined {
  if (!value) return undefined;
  const n = toCents(Number(value));
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

export async function generateMetadata() {
  return accountTitle((t) => t.home.hero.note);
}

/**
 * Noting a gift, on its own page: Home's "I gave …" and the Zakat al-Fitr
 * calculator send the kind and the amount in the address, filled in here.
 */
export default async function NoteGiftPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; amount?: string; asnaf?: string }>;
}) {
  const params = await searchParams;
  const user = (await getCurrentUser())!;
  const { settings, giving, outstanding, phase } = await loadReckoning(user.id);
  const { t } = await accountText(settings.locale);
  // Sadaqah is given and let go, not noted: a link asking for it opens zakat.
  const asked = parseGivingType(params.type);
  const recipients = [...new Set(giving.map((r) => r.recipient).filter((x): x is string => Boolean(x)))];
  return (
    <div>
      <BackLink href="/giving">{t.give.title}</BackLink>
      <h1 className="mt-3 font-serif text-h1 text-ink md:text-h1-lg">{t.home.hero.note}</h1>
      <div className="mt-6">
        <GiftForm
          currency={settings.currency}
          recipients={recipients}
          defaultType={asked && asked !== "sadaqah" ? asked : "zakat"}
          defaultAmount={parseAmount(params.amount)}
          defaultAsnaf={parseAsnaf(params.asnaf)}
          outstanding={outstanding}
          payable={phase === "payable"}
        />
      </div>
    </div>
  );
}
