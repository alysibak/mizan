import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import BackLink from "@/components/BackLink";
import { IconArrow } from "@/components/icons";
import { ExampleBanner, NeedCard } from "@/components/neighbours/NeedBits";
import { ensureExample, listedNeeds, neighboursMode, partnerBySlug, partnerTotals } from "@/lib/neighbours-store";
import { formatMoney } from "@/lib/money";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const partner = neighboursMode() === "off" ? null : await partnerBySlug((await params).slug);
  if (!partner) return { title: "Not found" };
  return {
    title: `${partner.name}, ${partner.city}: needs near you`,
    description: `Needs checked in person by ${partner.name}. Give to the mosque, and hear back when it arrives.`,
    robots: neighboursMode() === "on" ? undefined : { index: false, follow: false },
  };
}

/** A partner's own page: who they are, how they check, how to give, what they have done. */
export default async function PartnerPage({ params }: Props) {
  const mode = neighboursMode();
  if (mode === "off") notFound();
  await ensureExample();
  const partner = await partnerBySlug((await params).slug);
  if (!partner) notFound();
  const [list, totals] = await Promise.all([listedNeeds({ partnerId: partner.id }), partnerTotals(partner.id)]);
  const year = new Date().getUTCFullYear();

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-gutter pb-16 pt-4 md:px-10 md:pt-8">
        <div className="max-w-3xl">
          <BackLink href="/neighbours">All needs</BackLink>
          {mode === "demo" ? (
            <div className="mt-4">
              <ExampleBanner />
            </div>
          ) : null}
          <header className="mt-6">
            <h1 className="font-serif text-h1 text-ink sm:text-h1-lg">{partner.name}</h1>
            <p className="mt-1 text-lg text-sage">{partner.city}</p>
          </header>

          {/* What it has done this year: two figures between hairlines. */}
          <dl className="mt-8 grid grid-cols-2 border-y border-mist" aria-label={`So far in ${year}`}>
            <div className="py-4 pe-4">
              <dt className="text-label text-sage">Needs met in {year}</dt>
              <dd className="mt-1 font-serif text-[2rem] font-medium leading-none text-ink nums">{totals.met}</dd>
            </div>
            <div className="border-s border-mist py-4 ps-4">
              <dt className="text-label text-sage">Passed on in {year}</dt>
              <dd className="mt-1 font-serif text-[2rem] font-medium leading-none text-ink nums">
                {formatMoney(totals.passedOn, partner.currency, "en-CA", { whole: true })}
              </dd>
            </div>
          </dl>
          {/* Where zakat went, so givers can see it was kept for zakat needs. */}
          {totals.zakat > 0 ? (
            <p className="mt-3 text-base text-sage nums">
              Of this, {formatMoney(totals.zakat, partner.currency, "en-CA", { whole: true })} was zakat.
            </p>
          ) : null}

          <section aria-labelledby="open-needs" className="mt-12">
            <h2 id="open-needs" className="font-serif text-h2 text-ink">
              Needs now
            </h2>
            {list.length ? (
              <ul className="mt-4 border-t border-mist">
                {list.map((v) => (
                  <NeedCard key={v.need.id} view={v} />
                ))}
              </ul>
            ) : (
              <p className="mt-4 border-y border-mist py-6 text-base text-sage">Nothing is listed right now.</p>
            )}
          </section>

          {partner.about ? (
            <section aria-labelledby="about" className="mt-12">
              <h2 id="about" className="font-serif text-h2 text-ink">
                How we check each need
              </h2>
              <p className="mt-3 max-w-2xl whitespace-pre-line text-base leading-relaxed text-sage">{partner.about}</p>
            </section>
          ) : null}

          {partner.howToGive ? (
            <section aria-labelledby="how-to-give" className="mt-12">
              <h2 id="how-to-give" className="font-serif text-h2 text-ink">
                How to give
              </h2>
              <p className="mt-3 max-w-2xl whitespace-pre-line text-base leading-relaxed text-ink">{partner.howToGive}</p>
              <p className="mt-3 max-w-2xl text-base text-sage">
                Choose a need first: it gives you a code to put on your payment.
              </p>
            </section>
          ) : null}

          {partner.contact ? (
            <p className="mt-8 text-base text-ink">
              <span className="text-sage">Questions: </span>
              {partner.contact}
            </p>
          ) : null}

          <div className="mt-10 border-t border-mist pt-4">
            <Link
              href={`/neighbours/at/${partner.slug}/poster`}
              className="group inline-flex min-h-[44px] items-center gap-2 text-label font-semibold text-pine hover:text-ink"
            >
              A poster for the noticeboard
              <IconArrow className="h-5 w-5 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
