import type { Metadata } from "next";
import { notFound } from "next/navigation";
import LanguageFrame from "@/components/LanguageFrame";
import { PREFIXED_LOCALES, isLocale } from "@/i18n/config";

// Only the languages Mizan has; anything else under this segment is a 404
// without rendering (and without caching a page for each path a bot tries).
export const dynamicParams = false;

export function generateStaticParams() {
  return PREFIXED_LOCALES.map((locale) => ({ locale }));
}

/** Adding Mizan to the home screen from these pages gives an app in this language. */
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) && locale !== "en" ? { manifest: `/${locale}/manifest.webmanifest` } : {};
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale) || locale === "en") notFound();
  return <LanguageFrame locale={locale}>{children}</LanguageFrame>;
}
