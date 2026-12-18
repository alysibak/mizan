import { notFound } from "next/navigation";
import FarmView, { farmMetadata } from "@/components/public/FarmView";
import { isLocale } from "@/i18n/config";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return isLocale(locale) ? farmMetadata(locale) : {};
}

export default async function LocalizedFarm({ params }: Props) {
  const { locale } = await params;
  return isLocale(locale) ? <FarmView locale={locale} /> : notFound();
}
