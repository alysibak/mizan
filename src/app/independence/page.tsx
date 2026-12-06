import type { Metadata } from "next";
import Link from "next/link";
import AboutFrame from "@/components/AboutFrame";
import { donateUrl } from "@/lib/donate";
import { operatorName } from "@/lib/legal";
import { scholarReview } from "@/lib/review";

export const metadata: Metadata = {
  title: "Independent, and staying that way",
  description:
    "Mizan has no ads, sells no data, and takes no money from the charities or mosques it mentions. What it promises, and how it is paid for.",
  alternates: { canonical: "/independence" },
};

/** What Mizan will never do, and how it is kept going without it. */
export default function IndependencePage() {
  const review = scholarReview();
  const donate = donateUrl();
  return (
    <AboutFrame>
      <p className="eyebrow mt-4">Independence</p>
      <h1 className="mt-2 font-serif text-4xl text-ink">Independent, and staying that way</h1>
      <p className="mt-4 text-base leading-relaxed text-sage">
        Nearly every zakat calculator belongs to someone who benefits from your answer: a charity that wants your
        zakat, an app that wants a subscription. Mizan wants nothing from you. These are its promises.
      </p>

      <section className="mt-8 space-y-4">
        <h2 className="font-serif text-2xl text-ink">What Mizan will never do</h2>
        <ul className="list-disc space-y-3 ps-5 text-base leading-relaxed text-sage">
          <li>
            <strong className="text-ink">No ads.</strong> Not on any page, not in the app, not ever.
          </li>
          <li>
            <strong className="text-ink">No data sold or shared.</strong> The calculator works in your browser and
            sends nothing but your currency code. An account keeps your figures for you alone. See{" "}
            <Link href="/privacy" className="text-pine hover:underline">
              privacy
            </Link>
            .
          </li>
          <li>
            <strong className="text-ink">No money from charities or mosques.</strong> Nobody pays to be mentioned,
            listed or recommended, and Mizan never handles a gift or takes a cut of one.
          </li>
          <li>
            <strong className="text-ink">No steering.</strong> Mizan tells you who may receive zakat; it never tells
            you which organisation to give it to.
          </li>
        </ul>
      </section>

      <section className="mt-10 space-y-3">
        <h2 className="font-serif text-2xl text-ink">Who stands behind the answers</h2>
        <p className="text-base leading-relaxed text-sage">
          {review
            ? `The rulings were reviewed by ${review.by} on ${review.on}.`
            : "No scholar has reviewed Mizan’s rulings yet. Until one has, every answer shows the views and evidence behind it, and says plainly that it is not a fatwa."}{" "}
          <Link href="/method" className="text-pine hover:underline">
            How the numbers are made
          </Link>{" "}
          lists the method, its version and what changed.
        </p>
      </section>

      <section className="mt-10 space-y-3">
        <h2 className="font-serif text-2xl text-ink">Who runs it, and how it is paid for</h2>
        <p className="text-base leading-relaxed text-sage">
          Mizan is run by {operatorName()}. Its code is open under the AGPL-3.0 licence, so anyone can check what it
          does with what you type. Hosting, scholarly review and translation are paid for by the people who run it
          {donate ? ", and by gifts given as sadaqah jariyah" : ""}.
        </p>
        {donate ? (
          <p>
            <Link href="/donate" className="btn-primary">
              Help keep Mizan free
            </Link>
          </p>
        ) : null}
      </section>
    </AboutFrame>
  );
}
