import QuizView, { quizMetadata } from "@/components/public/QuizView";

export const metadata = quizMetadata("en");

export default function QuizPage() {
  return <QuizView locale="en" />;
}
