import RamadanView, { ramadanMetadata } from "@/components/public/RamadanView";

export const metadata = ramadanMetadata("en");

export default function RamadanPage() {
  return <RamadanView locale="en" />;
}
