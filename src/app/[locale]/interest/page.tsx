import { notFound } from "next/navigation";
import InterestView, { interestMetadata } from "@/components/public/InterestView";
import { isLocale } from "@/i18n/config";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return isLocale(locale) ? interestMetadata(locale) : {};
}

export default async function LocalizedInterest({ params }: Props) {
  const { locale } = await params;
  return isLocale(locale) ? <InterestView locale={locale} /> : notFound();
}
