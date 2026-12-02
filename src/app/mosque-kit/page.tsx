import type { Metadata } from "next";
import Link from "next/link";
import { renderSVG } from "uqr";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import PrintButton from "@/components/public/PrintButton";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Mosque kit: a zakat clinic for Ramadan",
  description:
    "Everything a mosque needs to help its people work out their zakat in Ramadan: a slide, five minutes of notes for the imam, a guide for volunteers, the poster and the paper worksheet. Free to print.",
  alternates: { canonical: "/mosque-kit" },
};

/** One part of the kit: on paper, each starts on a new page. */
function Part({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-14 break-before-page print:mt-0">
      <h2 id={id} className="font-serif text-3xl text-ink">
        {title}
      </h2>
      <div className="mt-4 space-y-4 text-base leading-relaxed text-ink">{children}</div>
    </section>
  );
}

/**
 * For mosques that host a zakat clinic: volunteers sitting with elders and
 * newcomers, the paper worksheet, and the guide read aloud. In English for
 * now; the poster and the worksheet are in all eight languages.
 */
export default function MosqueKitPage() {
  const target = new URL("/guide", siteUrl());
  const qr = renderSVG(target.toString(), { border: 0, ecc: "M", blackColor: "#000000", whiteColor: "#ffffff" }).replace(
    "<svg",
    '<svg aria-hidden="true" focusable="false"',
  );
  const shown = `${target.host}${target.pathname}`;
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-5 pb-20 pt-6 md:px-10 print:max-w-none print:p-0">
        <header className="print:hidden">
          <p className="eyebrow">For mosques</p>
          <h1 className="mt-2 font-serif text-4xl leading-tight text-ink sm:text-5xl">A zakat clinic for Ramadan</h1>
          <p className="mt-4 text-lg leading-relaxed text-sage">
            Many people never work out their zakat because no one has sat with them to do it. A clinic is a table
            after Jumu‘ah or on a weekend, a few volunteers, and this kit. Mizan is free, has no ads, and never
            asks anyone for money.
          </p>
          <ul className="mt-6 space-y-2 text-base">
            <li>
              <Link href="/poster" className="text-pine hover:underline">
                The poster for your noticeboard
              </Link>{" "}
              <span className="text-sage">— in eight languages, with a code that opens the guide.</span>
            </li>
            <li>
              <Link href="/worksheet" className="text-pine hover:underline">
                The paper worksheet
              </Link>{" "}
              <span className="text-sage">— for anyone without a phone, or who prefers paper.</span>
            </li>
          </ul>
          <div className="mt-6">
            <PrintButton label="Print the kit" />
          </div>
        </header>

        <section
          aria-label="Slide"
          className="mt-12 flex aspect-video flex-col justify-between border border-mist bg-white p-8 text-black shadow-sm sm:p-12 print:mt-0 print:border-0 print:shadow-none"
        >
          <p className="font-serif text-xl tracking-wide">Mizan · الميزان</p>
          <div className="flex flex-wrap items-center gap-8">
            <div>
              <p className="font-serif text-4xl leading-tight sm:text-5xl">Work out your zakat in five minutes</p>
              <p className="mt-4 text-xl">Free · no sign-up · nothing you type is kept</p>
              <p className="mt-2 text-xl">Volunteers can sit with you after the prayer</p>
            </div>
            <div
              className="h-36 w-36 shrink-0 sm:h-44 sm:w-44 [&>svg]:h-full [&>svg]:w-full"
              role="img"
              aria-label={`Scan to open the guide: ${target.toString()}`}
              dangerouslySetInnerHTML={{ __html: qr }}
            />
          </div>
          <p className="break-all font-mono text-lg" dir="ltr">
            {shown}
          </p>
        </section>

        <Part id="imam" title="Five minutes for the imam">
          <p className="text-sage">Notes to speak from after Jumu‘ah, or before a clinic opens. Say it in your own words.</p>
          <ol className="list-decimal space-y-3 ps-5">
            <li>
              <strong>Zakat is a pillar, not a donation.</strong> Allah joins it to prayer again and again in the
              Quran. It is a right of the poor in our wealth (al-Ma‘arij 70:24–25).
            </li>
            <li>
              <strong>Who owes it.</strong> Anyone whose savings stay above the nisab for a lunar year gives 2.5% of
              them. By silver, the nisab is a modest sum, and today’s figure is one scan away. Many people here owe
              zakat and do not know it.
            </li>
            <li>
              <strong>What counts.</strong> Cash, money in the bank, gold and silver kept as savings, shares, money
              owed to you, stock in your shop. Your home, your car and what you use are not counted.
            </li>
            <li>
              <strong>Who may receive it.</strong> The eight kinds of people in Surah al-Tawbah (9:60): the poor
              and the needy first. Not your parents or children, whom you already support; your brothers, sisters
              and cousins in need may receive it.
            </li>
            <li>
              <strong>Zakat al-Fitr.</strong> For every member of the household, before the Eid prayer.
            </li>
            <li>
              <strong>How to start.</strong> Scan the code on the poster, or sit with a volunteer at the clinic
              table today. Nothing anyone types is kept. If you are unsure of a ruling, ask.
            </li>
          </ol>
        </Part>

        <Part id="volunteers" title="Running the clinic: a guide for volunteers">
          <h3 className="font-serif text-xl">Before</h3>
          <ul className="list-disc space-y-2 ps-5">
            <li>Print worksheets and pens. Put the poster up a week before, in the languages your people read.</li>
            <li>A quiet table, two chairs per volunteer, and a phone or tablet with the guide open.</li>
            <li>Turn on read aloud and larger text for elders: both are on every page.</li>
            <li>Know who to send fiqh questions to: the imam, or a named teacher.</li>
          </ul>
          <h3 className="font-serif text-xl">During</h3>
          <ul className="list-disc space-y-2 ps-5">
            <li>Let the person hold the phone or the pen. You read and explain; they decide.</li>
            <li>Go line by line: cash, bank, gold, then the rest. “I’m not sure” is a fine answer: the guide gives a range.</li>
            <li>Never write down their name or their figures on anything you keep. Do not photograph a worksheet.</li>
            <li>Do not take their zakat at the table unless your mosque’s own zakat fund does so, with receipts.</li>
            <li>When a question is about a ruling, not arithmetic, send it to the imam. Mizan’s answer is an estimate, not a fatwa.</li>
          </ul>
          <h3 className="font-serif text-xl">After</h3>
          <ul className="list-disc space-y-2 ps-5">
            <li>They take the worksheet home. Offer to set a reminder on their phone for next year’s zakat day.</li>
            <li>Count how many people you helped, and nothing else: no names, no amounts.</li>
            <li>Tell us what was hard on the page, with Report a problem at the bottom of any page.</li>
          </ul>
        </Part>
      </main>
      <SiteFooter />
    </div>
  );
}
