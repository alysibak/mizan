import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import ShareButton from "@/components/public/ShareButton";
import BackLink from "@/components/BackLink";
import { ExampleBanner, NeedBar, NeedIcon, ZakatBadge, progressWords, stateWords } from "@/components/neighbours/NeedBits";
import PledgeBox from "@/components/neighbours/PledgeBox";
import ReportNeed from "@/components/neighbours/ReportNeed";
import ReadAloud from "@/components/ReadAloud";
import { kindLabel } from "@/lib/neighbours";
import { ensureExample, neighboursMode, publicNeed } from "@/lib/neighbours-store";
import { formatMoney } from "@/lib/money";
import { messagesFor } from "@/i18n/messages";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = neighboursMode() === "off" ? null : await publicNeed((await params).id);
  if (!found) return { title: "Not found" };
  return {
    title: found.need.title,
    description: `Checked by ${found.partner.name}, ${found.partner.city}. ${progressWords(found.progress, found.need.amount, found.partner.currency)}`,
    robots: neighboursMode() === "on" ? undefined : { index: false, follow: false },
  };
}

/** One need: what it is, who checked it, how far it has got, and "I'll give this". */
export default async function NeedPage({ params }: Props) {
  const mode = neighboursMode();
  if (mode === "off") notFound();
  await ensureExample();
  const found = await publicNeed((await params).id);
  if (!found) notFound();
  const { need, partner, progress, state, daysLeft } = found;
  const money = (n: number) => formatMoney(n, partner.currency);
  const words = stateWords(state, daysLeft);

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-gutter pb-16 pt-4 md:px-10 md:pt-8">
        <div className="max-w-2xl">
          <BackLink href="/neighbours">All needs</BackLink>
          {mode === "demo" ? (
            <div className="mt-4">
              <ExampleBanner />
            </div>
          ) : null}

          <header className="mt-6">
            <p className="flex items-center gap-2.5 text-label font-semibold text-sage">
              <NeedIcon kind={need.kind} />
              {kindLabel(need.kind)}
            </p>
            <h1 className="mt-3 font-serif text-h1 text-ink sm:text-h1-lg">{need.title}</h1>
            <p className="mt-3 text-base text-sage">
              Checked in person by{" "}
              <Link
                href={`/neighbours/at/${partner.slug}`}
                className="font-semibold text-pine underline decoration-pine/40 underline-offset-[0.2em] hover:decoration-pine"
              >
                {partner.name}
              </Link>
              , {partner.city}
            </p>
          </header>

          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
            <ZakatBadge zakat={need.zakat} />
            <ReadAloud
              text={[
                need.title,
                `Checked in person by ${partner.name}, ${partner.city}.`,
                need.zakat ? "Zakat can go here." : "Charity only, not zakat.",
                need.story,
                progressWords(progress, need.amount, partner.currency),
              ]
                .filter(Boolean)
                .join(" ")}
              lang="en"
              listen={messagesFor("en").common.listen}
              stop={messagesFor("en").common.stopListening}
            />
          </div>

          {need.story ? <p className="mt-6 whitespace-pre-line text-lg leading-relaxed text-ink">{need.story}</p> : null}

          {/* How far it has got: what arrived leads, in the figures' face. */}
          <section aria-label="How far it has got" className="mt-8 border-t border-mist pt-6">
            <p className="text-base text-sage nums">
              <span className="font-serif text-[2rem] font-medium leading-none text-ink">{money(progress.received)}</span>{" "}
              of {money(need.amount)} has arrived
            </p>
            <div className="mt-4">
              <NeedBar progress={progress} label={progressWords(progress, need.amount, partner.currency)} />
            </div>
            {progress.pledged > 0 || words ? (
              <p className="mt-3 flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm text-sage nums">
                {progress.pledged > 0 ? <span>{money(progress.pledged)} more promised</span> : null}
                {words ? <span>{words}</span> : null}
              </p>
            ) : null}
            {need.thanks && state === "met" ? (
              <blockquote className="mt-6 border-s-2 border-brass ps-4 text-base leading-relaxed text-ink">
                {need.thanks}
                <footer className="mt-1 text-sm text-sage">{partner.name}</footer>
              </blockquote>
            ) : null}
          </section>

          {state === "open" ? (
            <div className="mt-10">
              <PledgeBox
                needId={need.id}
                title={need.title}
                partner={partner.name}
                currency={partner.currency}
                room={progress.room}
                zakat={need.zakat}
                easy={messagesFor("en").common.easy}
              />
            </div>
          ) : null}

          <div className="mt-10 space-y-2 border-t border-mist pt-4">
            <ShareButton
              label="Share this need"
              text={`${need.title}. Checked by ${partner.name}.`}
              path={`/neighbours/${need.id}`}
              labels={messagesFor("en").common.share}
            />
            <ReportNeed needId={need.id} />
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
