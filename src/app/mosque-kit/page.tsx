import type { Metadata } from "next";
import type { ComponentType, ReactNode } from "react";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import {
  IconAddPhone,
  IconNotice,
  IconReceipt,
  IconScreen,
  IconSpeech,
  IconTick,
  IconUsers,
} from "@/components/icons";
import KitSlide from "@/components/public/KitSlide";
import PrintPart from "@/components/public/PrintPart";
import { messagesFor } from "@/i18n/messages";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Mosque kit: a zakat clinic for Ramadan",
  description:
    "Everything a mosque needs to help its people work out their zakat in Ramadan: a slide, five minutes of notes for the imam, a guide for volunteers, the poster and the paper worksheet. Free to print.",
  alternates: { canonical: "/mosque-kit" },
};

type Icon = ComponentType<{ className?: string }>;

/** The button that clears a shared phone, as it reads on the first page. */
const START_AGAIN = messagesFor("en").landing.back.fresh;

/** Everything in the kit, as pictures to tap. */
const KIT: { href: string; title: string; body: string; Icon: Icon }[] = [
  { href: "/poster", title: "The poster", body: "For the noticeboard, in eight languages.", Icon: IconNotice },
  { href: "/worksheet", title: "Paper worksheet", body: "For anyone who prefers pen and paper.", Icon: IconReceipt },
  { href: "/mosque-kit/slide", title: "The slide", body: "For the screen in the prayer hall.", Icon: IconScreen },
  { href: "#imam", title: "Notes for the imam", body: "Five minutes after Jumu‘ah.", Icon: IconSpeech },
  { href: "#volunteers", title: "Volunteer guide", body: "How to sit with someone and help.", Icon: IconUsers },
  { href: "/phone", title: "Mizan on a phone", body: "So it is one tap away next year.", Icon: IconAddPhone },
];

/** A clinic from start to finish, with what each step needs. */
const STEPS: { when: string; what: string; links: { href: string; label: string }[] }[] = [
  {
    when: "A week before",
    what: "Put the poster up, in the languages your people read, and print worksheets. The imam announces the clinic after Jumu‘ah, from the notes below.",
    links: [
      { href: "/poster", label: "Open the poster" },
      { href: "/worksheet", label: "Open the worksheet" },
      { href: "#imam", label: "Notes for the imam" },
    ],
  },
  {
    when: "On the day",
    what: "Show the slide on the screen. Set up a quiet table: two chairs for each volunteer, worksheets and pens, and a phone or tablet with the guide open.",
    links: [{ href: "/mosque-kit/slide", label: "Show the slide" }],
  },
  {
    when: "At the table",
    what: "Sit with each person and work it out together, line by line. Write nothing down, and clear the phone or tablet before the next person sits down. Before they leave, help them put Mizan on their own phone for next year.",
    links: [
      { href: "#volunteers", label: "Volunteer guide" },
      { href: "/phone", label: "Put Mizan on a phone" },
    ],
  },
];

/** Notes for the imam: a heading to glance at, then what to say. */
const IMAM: { title: string; body: string }[] = [
  {
    title: "Zakat is a pillar, not a donation.",
    body: "Allah joins it to prayer again and again in the Quran. It is a right of the poor in our wealth (al-Ma‘arij 70:24–25).",
  },
  {
    title: "Who owes it.",
    body: "Anyone whose savings stay above the nisab for a lunar year gives 2.5% of them. By silver, the nisab is a modest sum, and today’s figure is one scan away. Many people here owe zakat and do not know it.",
  },
  {
    title: "What counts.",
    body: "Cash, money in the bank, gold and silver kept as savings, shares, money owed to you, stock in your shop. Your home, your car and what you use are not counted.",
  },
  {
    title: "Who may receive it.",
    body: "The eight kinds of people in Surah al-Tawbah (9:60): the poor and the needy first. Not your parents or children, whom you already support; your brothers, sisters and cousins in need may receive it.",
  },
  { title: "Zakat al-Fitr.", body: "For every member of the household, before the Eid prayer." },
  {
    title: "How to start.",
    body: "Scan the code on the poster, or sit with a volunteer at the clinic table today. What you type stays on your phone, and the one on the table is cleared after each person. If you are unsure of a ruling, ask.",
  },
];

/** The volunteers' guide, as boxes to tick on paper. */
const VOLUNTEERS: { when: string; items: string[] }[] = [
  {
    when: "Before",
    items: [
      "Print worksheets and bring pens. Put the poster up a week before, in the languages your people read.",
      "A quiet table, two chairs for each volunteer, and a phone or tablet with the guide open. Not one with your own zakat on it: it is cleared after each person.",
      "Turn on read aloud and larger text for elders: both are on every page.",
      "Know who to send fiqh questions to: the imam, or a named teacher.",
    ],
  },
  {
    when: "During",
    items: [
      "Let the person hold the phone or the pen. You read and explain; they decide.",
      "Go line by line: cash, bank, gold, then the rest. “I’m not sure” is a fine answer: the guide gives a range.",
      "Never write down their name or their figures on anything you keep. Do not photograph a worksheet.",
      "Do not take their zakat at the table unless your mosque’s own zakat fund does so, with receipts.",
      "When a question is about a ruling, not arithmetic, send it to the imam. Mizan’s answer is an estimate, not a fatwa.",
    ],
  },
  {
    when: "After",
    items: [
      `Clear the table’s phone or tablet, so the next person does not see their figures: on Mizan’s first page, tap “${START_AGAIN}” and say yes to what it asks.`,
      "They take the worksheet home. Offer to set a reminder on their phone for next year’s zakat day.",
      "Help them put Mizan on their phone: open “Put Mizan on your phone” on yours, and let them scan its code.",
      "Count how many people you helped, and nothing else: no names, no amounts.",
      "Tell us what was hard on the page, with Report a problem at the bottom of any page.",
    ],
  },
];

/** A number in a circle, for a step. */
function Num({ n }: { n: number }) {
  return (
    <span
      className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-pine font-serif text-lg text-porcelain nums"
      aria-hidden
    >
      {n}
    </span>
  );
}

/**
 * One part of the kit to print. On paper each starts a new page, under a
 * line saying where it came from; "Print this" prints it alone.
 */
function Part({
  id,
  title,
  lead,
  printLabel,
  host,
  children,
}: {
  id: string;
  title: string;
  lead: string;
  printLabel: string;
  host: string;
  children: ReactNode;
}) {
  return (
    <section data-part={id} aria-labelledby={id} className="mt-16 break-before-page print:mt-0">
      <p className="mb-6 hidden border-b border-mist pb-2 text-sm text-sage print:block">
        Mizan · mosque kit · {host}/mosque-kit
      </p>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h2 id={id} className="font-serif text-3xl leading-tight text-ink">
            {title}
          </h2>
          <p className="mt-2 text-base text-sage">{lead}</p>
        </div>
        <PrintPart part={id} label={printLabel} />
      </div>
      <div className="card mt-6 p-5 sm:p-8 print:border-0 print:p-0">{children}</div>
    </section>
  );
}

/**
 * For mosques that host a zakat clinic: volunteers sitting with elders and
 * newcomers, the paper worksheet, and the guide read aloud. In English for
 * now; the poster, the worksheet and the phone page are in all eight
 * languages.
 */
export default function MosqueKitPage() {
  const host = new URL(siteUrl()).host;
  return (
    <div className="relative min-h-screen overflow-x-clip bg-porcelain bg-pine-wash">
      <div className="pointer-events-none absolute inset-0 bg-grain opacity-80 print:hidden" aria-hidden />
      <SiteHeader />
      <main className="relative z-10 mx-auto max-w-3xl px-5 pb-20 pt-8 md:px-10 print:max-w-none print:p-0">
        <header className="print:hidden">
          <p className="eyebrow">For mosques</p>
          <h1 className="mt-2 font-serif text-4xl leading-tight text-ink sm:text-5xl">A zakat clinic for Ramadan</h1>
          <p className="mt-4 text-lg leading-relaxed text-sage">
            Many people never work out their zakat because no one has sat with them to do it. A table after
            Jumu‘ah, a few volunteers and this kit are all a clinic needs.
          </p>
          <ul className="mt-5 flex flex-wrap gap-2">
            {["Free", "No sign-up", "What you type stays on the phone"].map((b) => (
              <li
                key={b}
                className="inline-flex items-center gap-1.5 rounded-full border border-pine/25 bg-pine/5 px-3 py-1.5 text-sm font-medium text-pine"
              >
                <IconTick />
                {b}
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <PrintPart label="Print the whole kit" primary />
            <Link href="/mosque-kit/slide" className="btn-ghost px-5 py-3 text-base">
              <IconScreen className="h-5 w-5" />
              Show the slide
            </Link>
          </div>
        </header>

        <section aria-labelledby="kit" className="mt-14 print:hidden">
          <h2 id="kit" className="font-serif text-2xl text-ink">
            What is in the kit
          </h2>
          <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {KIT.map(({ href, title, body, Icon }) => (
              <li key={href}>
                <Link href={href} className="card flex h-full flex-col gap-2 p-4 transition hover:border-pine">
                  <span
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-pine/30 bg-pine/5 text-pine"
                    aria-hidden
                  >
                    <Icon className="h-6 w-6" />
                  </span>
                  <span className="mt-1 font-medium leading-snug text-ink">{title}</span>
                  <span className="text-sm leading-snug text-sage">{body}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="steps" className="mt-14 print:hidden">
          <h2 id="steps" className="font-serif text-2xl text-ink">
            A clinic in three steps
          </h2>
          <ol className="mt-6">
            {STEPS.map((s, i) => (
              <li key={s.when} className="relative flex gap-4 pb-10 last:pb-0">
                {/* The thread from one step to the next. */}
                {i < STEPS.length - 1 ? (
                  <span className="absolute bottom-0 start-[19.5px] top-10 w-px bg-mist" aria-hidden />
                ) : null}
                <Num n={i + 1} />
                <div className="min-w-0 pt-1.5">
                  <h3 className="font-serif text-xl text-ink">{s.when}</h3>
                  <p className="mt-2 text-base leading-relaxed text-ink">{s.what}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {s.links.map((l) => (
                      <Link key={l.href} href={l.href} className="btn-ghost">
                        {l.label}
                      </Link>
                    ))}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section data-part="slide" aria-labelledby="slide" className="mt-16 print:mt-0">
          <div className="print:hidden">
            <h2 id="slide" className="font-serif text-3xl leading-tight text-ink">
              The slide
            </h2>
            <p className="mt-2 text-base text-sage">
              For the screen in the prayer hall, or a projector. Open it on the computer connected to the screen.
            </p>
          </div>
          <KitSlide className="mt-6 border border-mist shadow-sm print:mt-0 print:border-0 print:shadow-none" />
          <div className="mt-4 flex flex-wrap gap-2 print:hidden">
            <Link href="/mosque-kit/slide" className="btn-primary">
              <IconScreen className="h-5 w-5" />
              Show it full screen
            </Link>
            <PrintPart part="slide" label="Print the slide" />
          </div>
        </section>

        <Part
          id="imam"
          title="Five minutes for the imam"
          lead="Notes to speak from after Jumu‘ah, or before a clinic opens. Say it in your own words."
          printLabel="Print the notes"
          host={host}
        >
          <ol className="space-y-6">
            {IMAM.map((p, i) => (
              <li key={p.title} className="flex gap-4">
                <Num n={i + 1} />
                <div className="min-w-0 pt-1.5">
                  <h3 className="font-serif text-xl leading-snug text-ink">{p.title}</h3>
                  <p className="mt-1 text-base leading-relaxed text-ink">{p.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </Part>

        <Part
          id="volunteers"
          title="Running the clinic: a guide for volunteers"
          lead="Keep it on the table. Tick each box as you go."
          printLabel="Print the guide"
          host={host}
        >
          <div className="space-y-8">
            {VOLUNTEERS.map((g) => (
              <div key={g.when}>
                <h3 className="eyebrow text-pine">{g.when}</h3>
                <ul className="mt-3 space-y-3">
                  {g.items.map((t) => (
                    <li key={t} className="flex gap-3 text-base leading-relaxed text-ink">
                      <span className="mt-1 h-5 w-5 shrink-0 rounded-[3px] border-2 border-pine/50" aria-hidden />
                      <span className="min-w-0">{t}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Part>
      </main>
      <SiteFooter />
    </div>
  );
}
