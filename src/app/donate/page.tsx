import DonateView, { donateMetadata } from "@/components/public/DonateView";

export const metadata = donateMetadata("en");

// Read at request time, so a self-hosted image picks up its own DONATE_URL
// without a rebuild; built without one, the page would stay a 404.
export const dynamic = "force-dynamic";

export default function DonatePage() {
  return <DonateView locale="en" />;
}
