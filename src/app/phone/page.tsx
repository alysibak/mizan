import PhoneView, { phoneMetadata } from "@/components/public/PhoneView";

export const metadata = phoneMetadata("en");

export default function PhonePage() {
  return <PhoneView locale="en" />;
}
