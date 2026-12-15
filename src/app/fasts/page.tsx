import FastsView, { fastsMetadata } from "@/components/public/FastsView";

export const metadata = fastsMetadata("en");

export default function FastsPage() {
  return <FastsView locale="en" />;
}
