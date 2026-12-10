import { InEnglish } from "@/components/AppText";

/** Not translated yet: English, laid out left to right, with a line saying so. */
export default function EnglishOnlyLayout({ children }: { children: React.ReactNode }) {
  return <InEnglish>{children}</InEnglish>;
}
