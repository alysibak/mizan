import FamilyView, { familyMetadata } from "@/components/public/FamilyView";

export const metadata = familyMetadata("en");

export default function FamilyPage() {
  return <FamilyView locale="en" />;
}
