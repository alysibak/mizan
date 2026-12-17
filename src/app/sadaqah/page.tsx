import SadaqahView, { sadaqahMetadata } from "@/components/public/SadaqahView";

export const metadata = sadaqahMetadata("en");

export default function SadaqahPage() {
  return <SadaqahView locale="en" />;
}
