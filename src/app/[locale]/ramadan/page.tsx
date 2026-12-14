import { notFound } from "next/navigation";
import RamadanView, { ramadanMetadata } from "@/components/public/RamadanView";
import { isLocale } from "@/i18n/config";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return isLocale(locale) ? ramadanMetadata(locale) : {};
}

export default async function LocalizedRamadan({ params }: Props) {
  const { locale } = await params;
  return isLocale(locale) ? <RamadanView locale={locale} /> : notFound();
}
