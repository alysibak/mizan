import MyView, { myMetadata } from "@/components/public/MyView";

export const metadata = myMetadata("en");

export default function MyZakatPage() {
  return <MyView locale="en" />;
}
