import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { ExampleBanner, NeedCard } from "@/components/neighbours/NeedBits";
import { HowItWorks, NeighboursFolds } from "@/components/neighbours/HowItWorks";
import { IconArrow } from "@/components/icons";
import { ensureExample, listedNeeds, neighboursMode } from "@/lib/neighbours-store";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return {
    title: "Help a family near you",
    description:
      "Needs near you, each checked in person by a mosque you can visit. Give to the mosque, it passes it on, and you hear back when it arrives.",
    alternates: { canonical: "/neighbours" },
    // The example is for showing partners, not for search.
    robots: neighboursMode() === "on" ? undefined : { index: false, follow: false },
  };
}

/** Every need listed now, newest first; or only those zakat may go to. */
export default async function NeighboursPage({ searchParams }: { searchParams: Promise<{ zakat?: string }> }) {
  const mode = neighboursMode();
  if (mode === "off") notFound();
  await ensureExample();
  const zakatOnly = (await searchParams).zakat === "1";
  const list = await listedNeeds({ zakatOnly });

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-gutter pb-16 pt-6 md:px-10 md:pt-10">
        {/* One column at the start of the header's frame. */}
        <div className="max-w-3xl">
          {mode === "demo" ? (
            <div className="mb-8">
              <ExampleBanner />
            </div>
          ) : null}
          <header className="max-w-2xl">
            <h1 className="font-serif text-h1 text-ink sm:text-h1-lg">Help a family near you</h1>
            <p className="mt-3 text-lg leading-relaxed text-sage">
              Each need is checked in person by a mosque you can visit. You give to the mosque, it passes it on, and
              you hear back when it arrives.
            </p>
          </header>

          <div className="mt-8">
            <HowItWorks />
          </div>

          <section aria-labelledby="needs-now" className="mt-12">
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
              <h2 id="needs-now" className="font-serif text-h2 text-ink">
                Needs now
              </h2>
              {/* Which needs to show: two halves of one control, not two buttons. */}
              <nav aria-label="Show" className="segmented">
                <Link href="/neighbours" aria-current={zakatOnly ? undefined : "page"} className="segment">
                  All needs
                </Link>
                <Link href="/neighbours?zakat=1" aria-current={zakatOnly ? "page" : undefined} className="segment">
                  Zakat can go to these
                </Link>
              </nav>
            </div>

            {list.length ? (
              <ul className="mt-4 border-t border-mist" aria-label="Needs">
                {list.map((v) => (
                  <NeedCard key={v.need.id} view={v} />
                ))}
              </ul>
            ) : (
              <div className="mt-4 border-y border-mist py-6">
                <p className="text-base font-semibold text-ink">
                  {zakatOnly ? "No needs for zakat are listed right now." : "No needs are listed right now."}
                </p>
                <p className="mt-1 text-base text-sage">Please look again soon, or give through your mosque.</p>
              </div>
            )}

            <div className="mt-4">
              <Link
                href="/neighbours/mine"
                className="group inline-flex min-h-[44px] items-center gap-2 text-label font-semibold text-pine hover:text-ink"
              >
                What I promised
                <IconArrow className="h-5 w-5 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
              </Link>
            </div>
          </section>

          <div className="mt-12">
            <NeighboursFolds />
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
