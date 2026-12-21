import IndependenceView, { independenceMetadata } from "@/components/public/IndependenceView";

export const metadata = independenceMetadata("en");

export default function IndependencePage() {
  return <IndependenceView locale="en" />;
}
