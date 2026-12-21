import { notFound } from "next/navigation";
import IndependenceView, { independenceMetadata } from "@/components/public/IndependenceView";
import { isLocale } from "@/i18n/config";

type Props = { params: Promise<{ locale: string }> };

// Read at request time, so a self-hosted image picks up its own OPERATOR_NAME,
// REVIEWED_BY and DONATE_URL without a rebuild, as the English page does.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return isLocale(locale) ? independenceMetadata(locale) : {};
}

export default async function LocalizedIndependence({ params }: Props) {
  const { locale } = await params;
  return isLocale(locale) ? <IndependenceView locale={locale} /> : notFound();
}
