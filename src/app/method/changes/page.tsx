import type { Metadata } from "next";
import Link from "next/link";
import AboutFrame from "@/components/AboutFrame";
import { METHOD_CHANGES, THANKS } from "@/content/method-changes";

export const metadata: Metadata = {
  title: "What changed in the method",
  description:
    "Every change to how Mizan works out zakat: what changed, why, when, and whether a scholar has reviewed it.",
  alternates: { canonical: "/method/changes" },
};

const day = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** A link in the running text. */
const LINK = "text-pine underline decoration-pine/40 underline-offset-[0.2em] hover:decoration-pine";

/** The method's change log, newest first, and thanks to people who found mistakes. */
export default function MethodChangesPage() {
  return (
    <AboutFrame>
      <p className="eyebrow">How it works</p>
      <h1 className="mt-2 font-serif text-h1 text-ink sm:text-h1-lg">What changed, and why</h1>
      <p className="mt-3 text-base leading-relaxed text-sage">
        Every change to a ruling, a default or the sums, newest first. A change shows who reviewed it once a scholar
        has.{" "}
        <Link href="/method" className={LINK}>
          How Mizan works it out
        </Link>
      </p>

      {/* The log as lines of the register: when, which method and who checked it, then what and why. */}
      <ol className="mt-8 border-t border-mist">
        {METHOD_CHANGES.map((c) => (
          <li key={c.date + c.what} className="border-b border-mist py-5">
            <p className="text-sm text-sage nums">
              {day(c.date)} · Method {c.version} ·{" "}
              {c.reviewedBy ? `Reviewed by ${c.reviewedBy}` : "Not yet reviewed by a scholar"}
            </p>
            <p className="mt-1.5 text-base font-semibold leading-snug text-ink">{c.what}</p>
            <p className="mt-1.5 text-base leading-relaxed text-sage">Why: {c.why}</p>
          </li>
        ))}
      </ol>

      <section className="mt-12 space-y-3" aria-labelledby="thanks">
        <h2 id="thanks" className="font-serif text-h2 text-ink">
          Thank you for finding mistakes
        </h2>
        {THANKS.length ? (
          <ul className="space-y-2 text-base text-ink">
            {THANKS.map((t) => (
              <li key={t.name + t.date}>
                <span className="font-semibold">{t.name}</span>
                <span className="text-sage"> · {t.found} · {day(t.date)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-base text-sage">No one yet. Find a mistake a scholar confirms, and your name goes here.</p>
        )}
        <Link href="/report?kind=wrong&from=/method/changes" className="btn-ghost px-5">
          Report an answer that looks wrong
        </Link>
      </section>
    </AboutFrame>
  );
}
