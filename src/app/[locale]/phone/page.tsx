import { notFound } from "next/navigation";
import PhoneView, { phoneMetadata } from "@/components/public/PhoneView";
import { isLocale } from "@/i18n/config";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return isLocale(locale) ? phoneMetadata(locale) : {};
}

export default async function LocalizedPhone({ params }: Props) {
  const { locale } = await params;
  return isLocale(locale) ? <PhoneView locale={locale} /> : notFound();
}
