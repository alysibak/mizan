import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import BackLink from "@/components/BackLink";
import MyPromises from "@/components/neighbours/MyPromises";
import { neighboursMode } from "@/lib/neighbours-store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "What I promised", robots: { index: false, follow: false } };

/** The promises made on this phone, each with its code and whether it arrived. */
export default function MinePage() {
  if (neighboursMode() === "off") notFound();
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-gutter pb-16 pt-4 md:px-10 md:pt-8">
        <div className="max-w-2xl">
          <BackLink href="/neighbours">All needs</BackLink>
          <h1 className="mt-4 font-serif text-h1 text-ink sm:text-h1-lg">What I promised</h1>
          <p className="mt-3 text-base text-sage">Each promise made on this phone, its code, and whether it has arrived.</p>
          <div className="mt-8">
            <MyPromises />
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
