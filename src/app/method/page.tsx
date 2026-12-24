import type { Metadata } from "next";
import Link from "next/link";
import AboutFrame from "@/components/AboutFrame";
import { NISAB_GOLD_GRAMS, NISAB_SILVER_GRAMS, TOLA_NISAB_GRAMS, TOLA_NISAB_TOLAS } from "@/lib/nisab";
import { ZAKAT_RATE_LUNAR, ZAKAT_RATE_SOLAR } from "@/lib/zakat";
import { formatPercent } from "@/lib/money";
import { gradesReview, scholarReview } from "@/lib/review";
import { METHOD_CHANGES, THANKS } from "@/content/method-changes";

/** The method's version: raised whenever a ruling or a rule of the sums changes. */
const METHOD_VERSION = METHOD_CHANGES[0].version;
const METHOD_DATE = "December 2026";

export const metadata: Metadata = {
  title: "How it works",
  description:
    "How Mizan works out zakat, what its code checks, what is a modern estimate, and what you should check yourself.",
  alternates: { canonical: "/method" },
};

/** A link in the running text. */
const LINK = "text-pine underline decoration-pine/40 underline-offset-[0.2em] hover:decoration-pine";
/** A link on a line of its own, as the site's quiet actions are. */
const QUIET =
  "inline-flex min-h-[44px] items-center text-label font-semibold text-pine underline decoration-pine/40 decoration-1 underline-offset-[0.25em] hover:decoration-pine";

/** How the sums are done and what they rest on, in one place. */
export default function MethodPage() {
  const review = scholarReview();
  const grades = gradesReview();
  return (
    <AboutFrame>
      <p className="eyebrow">How it works</p>
      <h1 className="mt-2 font-serif text-h1 text-ink sm:text-h1-lg">How Mizan works it out</h1>

      {/* What this page is, and is not: a note on the brass rule, as the site's notes are. */}
      <section className="mt-6 border-s-2 border-brass ps-4" aria-labelledby="not-fatwa">
        <h2 id="not-fatwa" className="text-base font-semibold text-ink">
          This is not a fatwa
        </h2>
        <p className="mt-1 text-base leading-relaxed text-sage">
          Mizan helps you add up. The answer is only as good as the figures you type and the rulings you follow. For
          anything you are unsure of, ask someone of knowledge you trust.
        </p>
      </section>

      {/* The method's version and who has checked it: quiet lines between hairlines. */}
      <section className="mt-8 border-y border-mist py-4" aria-labelledby="version">
        <h2 id="version" className="text-label font-semibold text-ink">
          Method {METHOD_VERSION}, {METHOD_DATE}
        </h2>
        <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-sage">
          <li>
            {review
              ? `Rulings reviewed by ${review.by} on ${review.on}.`
              : "Rulings: not yet reviewed by a scholar. When they are, the reviewer’s name and the date appear here."}
          </li>
          <li>
            {grades
              ? `Strength of the evidence checked by ${grades.by} on ${grades.on}.`
              : "Strength of the evidence: not shown until a scholar has checked it."}
          </li>
          <li>
            <Link href="/independence" className={LINK}>
              No ads, no data sold, no money from charities
            </Link>
          </li>
        </ul>
      </section>

      <div className="mt-10 space-y-10 text-base leading-relaxed text-sage">
        <section className="space-y-3">
          <h2 className="font-serif text-h2 text-ink">The sum</h2>
          <ol className="list-decimal space-y-2 ps-5">
            <li>Add up what counts: cash, bank, gold and silver kept as savings, goods for sale, money you expect back.</li>
            <li>Take off debts you must pay soon.</li>
            <li>
              If what is left is at least the minimum (nisab), zakat is{" "}
              <span className="nums text-ink">{formatPercent(ZAKAT_RATE_LUNAR, 1)}</span> of it.
            </li>
          </ol>
          <p>
            The minimum is the value of {NISAB_SILVER_GRAMS} g of silver or {NISAB_GOLD_GRAMS} g of gold at today’s
            price. Silver gives the lower minimum, which many scholars advise as it is better for the poor; you can
            choose gold. Today’s prices come from free public sources, and you can always type your own.
          </p>
          <p>
            In Pakistani and Indian rupees and Bangladeshi taka, the weights are the ones mosques, banks and Pakistan’s
            State Bank announce there: {TOLA_NISAB_TOLAS.silver} tola of silver ({TOLA_NISAB_GRAMS.silver} g) and{" "}
            {TOLA_NISAB_TOLAS.gold} tola of gold ({TOLA_NISAB_GRAMS.gold} g). Both sets of weights convert the same 200
            dirhams and 20 mithqal; they differ by the weight taken for a dirham.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-h2 text-ink">Your zakat day</h2>
          <p>
            Zakat is due once a full lunar (Hijri) year has passed since you first had the minimum, and on that day
            every year after. Money that arrives during the year joins the year already running. Mizan counts the year
            on the Umm al-Qura calendar, or, in an account, on one worked out by a fixed rule if you choose it; either
            may be a day off from the moon where you live. If you dropped below the minimum during the year, the
            madhhabs differ on whether the year starts again, and the account lets you choose.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-h2 text-ink">What is fixed, and what is an estimate</h2>
          <ul className="space-y-3">
            <li>
              <span className="font-semibold text-ink">Fixed and tested: </span>
              the 2.5% rate, the nisab weights, the sum above, and that interest given away is never taken off zakat.
            </li>
            <li>
              <span className="font-semibold text-ink">Modern estimates you can change: </span>
              counting the year by the solar calendar (about{" "}
              <span className="nums text-ink">{formatPercent(ZAKAT_RATE_SOLAR, 3)}</span>, to make up for the longer
              year), and counting about 25% of shares kept for the long run.
            </li>
            <li>
              <span className="font-semibold text-ink">Where scholars differ: </span>
              jewellery you wear (your madhhab decides), gold or silver for the minimum, long loans, and pensions.
              Mizan says so where it comes up, and leaves the choice to you.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-h2 text-ink">Check it yourself</h2>
          <ol className="list-decimal space-y-2 ps-5">
            <li>Every answer shows how it was worked out: tap “How it was worked out”.</li>
            <li>
              Every ruling links to its source in the Quran and Sunnah, on{" "}
              <Link href="/sources" className={LINK}>
                Where the rules come from
              </Link>
              .
            </li>
            <li>Print your figures and go through them with someone of knowledge before you give.</li>
            <li>
              The code is open: the sums live in <code className="font-mono text-[0.9em] text-ink">src/lib/zakat.ts</code>{" "}
              and <code className="font-mono text-[0.9em] text-ink">src/lib/nisab.ts</code>, with tests.
            </li>
          </ol>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-h2 text-ink">What changed in {METHOD_VERSION}</h2>
          <ul className="list-disc space-y-2 ps-5">
            {METHOD_CHANGES.filter((c) => c.version === METHOD_VERSION).map((c) => (
              <li key={c.what}>{c.what}</li>
            ))}
          </ul>
          <Link href="/method/changes" className={QUIET}>
            Every change, and why
          </Link>
        </section>

        <section className="space-y-3" aria-labelledby="mistake">
          <h2 id="mistake" className="font-serif text-h2 text-ink">
            Found a mistake?
          </h2>
          <p>
            If an answer looks wrong to you, tell us which page and why. A scholar checks each report; if it was a
            mistake, it is corrected, the change is listed with the others, and you are thanked by name (or as you
            prefer).
            {THANKS.length
              ? ` ${THANKS.length} ${THANKS.length === 1 ? "person has" : "people have"} been thanked so far.`
              : ""}
          </p>
          <Link href="/report?kind=wrong&from=/method" className="btn-ghost px-5">
            Report an answer that looks wrong
          </Link>
        </section>
      </div>

      <p className="mt-12 flex gap-6 text-sm">
        <Link href="/privacy" className={LINK}>
          Privacy
        </Link>
        <Link href="/terms" className={LINK}>
          Terms
        </Link>
      </p>
    </AboutFrame>
  );
}
