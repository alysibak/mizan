import { notFound } from "next/navigation";
import FamilyView, { familyMetadata } from "@/components/public/FamilyView";
import { isLocale } from "@/i18n/config";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return isLocale(locale) ? familyMetadata(locale) : {};
}

export default async function LocalizedFamily({ params }: Props) {
  const { locale } = await params;
  return isLocale(locale) ? <FamilyView locale={locale} /> : notFound();
}
