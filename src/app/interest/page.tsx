import InterestView, { interestMetadata } from "@/components/public/InterestView";

export const metadata = interestMetadata("en");

export default function InterestPage() {
  return <InterestView locale="en" />;
}
