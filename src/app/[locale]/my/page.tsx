import { notFound } from "next/navigation";
import MyView, { myMetadata } from "@/components/public/MyView";
import { isLocale } from "@/i18n/config";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return isLocale(locale) ? myMetadata(locale) : {};
}

export default async function LocalizedMyZakat({ params }: Props) {
  const { locale } = await params;
  return isLocale(locale) ? <MyView locale={locale} /> : notFound();
}
