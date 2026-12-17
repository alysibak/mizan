import { notFound } from "next/navigation";
import SadaqahView, { sadaqahMetadata } from "@/components/public/SadaqahView";
import { isLocale } from "@/i18n/config";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return isLocale(locale) ? sadaqahMetadata(locale) : {};
}

export default async function LocalizedSadaqah({ params }: Props) {
  const { locale } = await params;
  return isLocale(locale) ? <SadaqahView locale={locale} /> : notFound();
}
