import { notFound } from "next/navigation";
import QuizView, { quizMetadata } from "@/components/public/QuizView";
import { isLocale } from "@/i18n/config";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return isLocale(locale) ? quizMetadata(locale) : {};
}

export default async function LocalizedQuiz({ params }: Props) {
  const { locale } = await params;
  return isLocale(locale) ? <QuizView locale={locale} /> : notFound();
}
