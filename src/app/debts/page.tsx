import DebtsView, { debtsMetadata } from "@/components/public/DebtsView";

export const metadata = debtsMetadata("en");

export default function DebtsPage() {
  return <DebtsView locale="en" />;
}
