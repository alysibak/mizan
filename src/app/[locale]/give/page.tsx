import { notFound } from "next/navigation";
import GiveView, { giveMetadata } from "@/components/public/GiveView";
import { isLocale } from "@/i18n/config";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return isLocale(locale) ? giveMetadata(locale) : {};
}

export default async function LocalizedGive({ params }: Props) {
  const { locale } = await params;
  return isLocale(locale) ? <GiveView locale={locale} /> : notFound();
}
