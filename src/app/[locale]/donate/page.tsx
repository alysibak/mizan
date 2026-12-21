import { notFound } from "next/navigation";
import DonateView, { donateMetadata } from "@/components/public/DonateView";
import { isLocale } from "@/i18n/config";

type Props = { params: Promise<{ locale: string }> };

// Read at request time, so a self-hosted image picks up its own DONATE_URL
// without a rebuild, as the English page does.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return isLocale(locale) ? donateMetadata(locale) : {};
}

export default async function LocalizedDonate({ params }: Props) {
  const { locale } = await params;
  return isLocale(locale) ? <DonateView locale={locale} /> : notFound();
}
