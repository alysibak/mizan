import { notFound } from "next/navigation";
import DebtsView, { debtsMetadata } from "@/components/public/DebtsView";
import { isLocale } from "@/i18n/config";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return isLocale(locale) ? debtsMetadata(locale) : {};
}

export default async function LocalizedDebts({ params }: Props) {
  const { locale } = await params;
  return isLocale(locale) ? <DebtsView locale={locale} /> : notFound();
}
