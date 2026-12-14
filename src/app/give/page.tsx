import GiveView, { giveMetadata } from "@/components/public/GiveView";

export const metadata = giveMetadata("en");

export default function GivePage() {
  return <GiveView locale="en" />;
}
