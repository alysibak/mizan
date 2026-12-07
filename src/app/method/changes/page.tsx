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

/** The method's change log, newest first, and thanks to people who found mistakes. */
export default function MethodChangesPage() {
  return (
    <AboutFrame>
      <p className="eyebrow mt-4">How it works</p>
      <h1 className="mt-2 font-serif text-4xl text-ink">What changed, and why</h1>
      <p className="mt-4 text-base leading-relaxed text-sage">
        Every change to a ruling, a default or the sums, newest first. A change
        shows who reviewed it once a scholar has.{" "}
        <Link href="/method" className="text-pine hover:underline">
          How Mizan works it out
        </Link>
      </p>

      <ol className="mt-8 space-y-4">
        {METHOD_CHANGES.map((c) => (
          <li key={c.date + c.what} className="border-s-2 border-mist ps-4">
            <p className="text-sm text-sage nums">
              {day(c.date)} · Method {c.version} ·{" "}
              {c.reviewedBy ? `Reviewed by ${c.reviewedBy}` : "Not yet reviewed by a scholar"}
            </p>
            <p className="mt-1 text-base text-ink">{c.what}</p>
            <p className="mt-1 text-sm leading-relaxed text-sage">Why: {c.why}</p>
          </li>
        ))}
      </ol>

      <section className="mt-12 space-y-3" aria-labelledby="thanks">
        <h2 id="thanks" className="font-serif text-2xl text-ink">
          Thank you for finding mistakes
        </h2>
        {THANKS.length ? (
          <ul className="space-y-2 text-base text-ink">
            {THANKS.map((t) => (
              <li key={t.name + t.date}>
                <span className="font-medium">{t.name}</span>
                <span className="text-sage"> · {t.found} · {day(t.date)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-base text-sage">No one yet. Find a mistake a scholar confirms, and your name goes here.</p>
        )}
        <Link href="/report?kind=wrong&from=/method/changes" className="btn-ghost inline-flex">
          Report an answer that looks wrong
        </Link>
      </section>
    </AboutFrame>
  );
}
