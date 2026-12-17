import { notFound } from "next/navigation";
import ShopView, { shopMetadata } from "@/components/public/ShopView";
import { isLocale } from "@/i18n/config";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return isLocale(locale) ? shopMetadata(locale) : {};
}

export default async function LocalizedShop({ params }: Props) {
  const { locale } = await params;
  return isLocale(locale) ? <ShopView locale={locale} /> : notFound();
}
