import { notFound } from "next/navigation";
import FastsView, { fastsMetadata } from "@/components/public/FastsView";
import { isLocale } from "@/i18n/config";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return isLocale(locale) ? fastsMetadata(locale) : {};
}

export default async function LocalizedFasts({ params }: Props) {
  const { locale } = await params;
  return isLocale(locale) ? <FastsView locale={locale} /> : notFound();
}
