import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AboutFrame from "@/components/AboutFrame";
import { donateUrl } from "@/lib/donate";

export const metadata: Metadata = {
  title: "Help keep Mizan free",
  description:
    "Mizan is free, with no ads and no data sold. It is kept going by gifts given as sadaqah jariyah, charity whose reward continues while people benefit.",
  alternates: { canonical: "/donate" },
};

/** Gifts to keep Mizan going, as sadaqah jariyah. Only once DONATE_URL is set. */
export default function DonatePage() {
  const url = donateUrl();
  if (!url) notFound();
  return (
    <AboutFrame>
      <p className="eyebrow mt-4">Support</p>
      <h1 className="mt-2 font-serif text-4xl text-ink">Help keep Mizan free</h1>
      <p className="mt-4 text-base leading-relaxed text-sage">
        The Prophet ﷺ said that when a person dies, their deeds end except three: a continuing charity, knowledge
        that benefits, and a child who prays for them (Sahih Muslim, from Abu Hurayrah). Every year that someone
        works out their zakat with Mizan, and gives it to someone in need, is that kind of benefit.
      </p>

      <section className="mt-8 space-y-3">
        <h2 className="font-serif text-2xl text-ink">What your gift pays for</h2>
        <ul className="list-disc space-y-2 ps-5 text-base leading-relaxed text-sage">
          <li>Scholars’ review of every answer, with their names on it.</li>
          <li>Native speakers checking each of the eight languages.</li>
          <li>Hosting, so Mizan stays fast, free and without ads.</li>
          <li>Printed worksheets and posters for mosques’ zakat clinics.</li>
        </ul>
      </section>

      <section className="mt-8 border border-brass/40 bg-brass/5 px-5 py-4">
        <p className="text-base leading-relaxed text-ink">
          This is sadaqah, not zakat. Give your zakat to people who may receive it:{" "}
          <Link href="/who-can-receive" className="text-pine hover:underline">
            Can I give zakat to…?
          </Link>
        </p>
      </section>

      <p className="mt-8">
        <a href={url} className="btn-primary" rel="noopener">
          Give as sadaqah jariyah
        </a>
      </p>
      <p className="mt-3 text-sm text-sage">
        Mizan takes no money from charities, mosques or advertisers.{" "}
        <Link href="/independence" className="text-pine hover:underline">
          Why it stays independent
        </Link>
      </p>
    </AboutFrame>
  );
}
