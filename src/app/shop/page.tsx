import ShopView, { shopMetadata } from "@/components/public/ShopView";

export const metadata = shopMetadata("en");

export default function ShopPage() {
  return <ShopView locale="en" />;
}
