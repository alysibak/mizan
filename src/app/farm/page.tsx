import FarmView, { farmMetadata } from "@/components/public/FarmView";

export const metadata = farmMetadata("en");

export default function FarmPage() {
  return <FarmView locale="en" />;
}
