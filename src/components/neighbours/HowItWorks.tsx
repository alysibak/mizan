import Link from "next/link";
import { IconCheckCircle, IconChevron, IconDome, IconOpenHand } from "@/components/icons";
import { PLEDGE_HOLD_DAYS, REPORTS_TO_PAUSE } from "@/lib/neighbours";

const STEPS = [
  { Icon: IconDome, text: "A mosque meets the family and checks the need." },
  { Icon: IconOpenHand, text: "You promise an amount and pay the mosque." },
  { Icon: IconCheckCircle, text: "The mosque passes it on. You hear it arrived." },
];

/**
 * Three lines, each with its pictogram: the whole idea before any words
 * about it, set like the home page's "Before you start".
 */
export function HowItWorks() {
  return (
    <section aria-labelledby="how-it-works" className="border-t border-mist pt-6">
      <h2 id="how-it-works" className="text-label font-semibold text-sage">
        How it works
      </h2>
      <ol className="mt-4 space-y-3.5">
        {STEPS.map(({ Icon, text }) => (
          <li key={text} className="flex items-start gap-3.5 text-base leading-snug text-ink">
            <Icon className="mt-px h-6 w-6 shrink-0 text-sage" />
            <span>{text}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** The questions people ask, folded: checking, money, privacy, and help for themselves. */
export function NeighboursFolds() {
  const folds: { q: string; a: React.ReactNode }[] = [
    {
      q: "How is each need checked?",
      a: (
        <>
          <p>
            The mosque or community group meets the family in person and sees the papers: the rent letter, the bill,
            the prescription. Usually two of its people agree before a need is listed. Mizan does not check needs
            itself, so each need says who checked it.
          </p>
          <p>
            Whether zakat can go to a need is decided by the mosque’s own scholar. Needs that are for general
            charity only say so.
          </p>
        </>
      ),
    },
    {
      q: "Where does my money go?",
      a: (
        <p>
          To the mosque, never to Mizan. You pay it the way it asks, with your code as the reference, and it passes
          the money on. A promise holds its place for {PLEDGE_HOLD_DAYS} days; if nothing arrives by then, the place
          goes to someone else. No more can be promised than is needed.
        </p>
      ),
    },
    {
      q: "Who can see the family?",
      a: (
        <p>
          No one here. Names, addresses, phone numbers and photos are never shown; a need says what is needed, not who
          needs it. If you think one could show who the family is, tap “Something wrong with this?” on it. After{" "}
          {REPORTS_TO_PAUSE} reports a need comes off the list until the mosque looks at it.
        </p>
      ),
    },
    {
      q: "I need help myself",
      a: (
        <p>
          Speak to one of the mosques here in person. They will listen, keep your name private, and decide with you
          what to ask for. Nothing is listed without your agreement.
        </p>
      ),
    },
    {
      q: "Our mosque would like to take part",
      a: (
        <p>
          <Link
            href="/neighbours/for-mosques"
            className="text-pine underline decoration-pine/40 underline-offset-[0.2em] hover:decoration-pine"
          >
            Read what taking part means
          </Link>
          : how needs are checked, what you agree to, and how to start.
        </p>
      ),
    },
  ];
  return (
    <section aria-labelledby="questions">
      <h2 id="questions" className="font-serif text-h2 text-ink">
        Questions
      </h2>
      {/* Folded like the questions on every other page: a line each, a chevron to open it. */}
      <div className="mt-4 divide-y divide-mist border-y border-mist">
        {folds.map((f) => (
          <details key={f.q} className="group">
            <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 py-3 text-base font-semibold text-ink [&::-webkit-details-marker]:hidden">
              <span className="min-w-0">{f.q}</span>
              <IconChevron className="h-5 w-5 shrink-0 text-sage transition-transform duration-200 group-open:rotate-180" />
            </summary>
            <div className="max-w-2xl space-y-3 pb-5 text-base leading-relaxed text-sage">{f.a}</div>
          </details>
        ))}
      </div>
    </section>
  );
}
