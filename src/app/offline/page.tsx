import type { Metadata } from "next";
import TroublePage from "@/components/TroublePage";
import { TROUBLE } from "@/i18n/trouble-words";

export const metadata: Metadata = { title: "Offline", robots: { index: false } };

/**
 * Shown by the service worker when a page cannot load. Static on purpose: it
 * is cached at install time and must never carry anyone's figures. A phone
 * fetches it again only when sw.js itself is new, so change both together.
 */
export default function OfflinePage() {
  return <TroublePage kind="offline" words={TROUBLE} />;
}
