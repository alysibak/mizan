import type { Metadata } from "next";
import type { ComponentType, ReactNode } from "react";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import {
  IconAddPhone,
  IconArrow,
  IconNotice,
  IconReceipt,
  IconScreen,
  IconSpeech,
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

/** Everything in the kit, as lines to tap. */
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

/** A step's number, in the figures' face: no circle around it. */
function Num({ n }: { n: number }) {
  return (
    <span className="w-6 shrink-0 font-serif text-[1.375rem] leading-7 text-sage nums" aria-hidden>
      {n}
    </span>
  );
}

/** A link to another part of the kit, in a line of text, not a button. */
function KitLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="group inline-flex min-h-[44px] items-center gap-1.5 text-label font-semibold text-pine hover:text-ink"
    >
      {children}
      <IconArrow className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
    </Link>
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
          <h2 id={id} className="font-serif text-h2 text-ink">
            {title}
          </h2>
          <p className="mt-2 text-base text-sage">{lead}</p>
        </div>
        <PrintPart part={id} label={printLabel} />
      </div>
      <div className="mt-6 border-t border-mist pt-6 print:border-0 print:pt-0">{children}</div>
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
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-gutter pb-20 pt-6 md:px-10 md:pt-10 print:max-w-none print:p-0">
        <div className="max-w-3xl print:max-w-none">
          <header className="max-w-2xl print:hidden">
            <p className="eyebrow">For mosques</p>
            <h1 className="mt-2 font-serif text-h1 text-ink sm:text-h1-lg">A zakat clinic for Ramadan</h1>
            <p className="mt-4 text-lg leading-relaxed text-sage">
              Many people never work out their zakat because no one has sat with them to do it. A table after
              Jumu‘ah, a few volunteers and this kit are all a clinic needs. It is free, needs no sign-up, and what
              anyone types stays on the phone.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <PrintPart label="Print the whole kit" primary />
              <Link href="/mosque-kit/slide" className="btn-ghost px-5">
                <IconScreen className="h-5 w-5" />
                Show the slide
              </Link>
            </div>
          </header>

          <section aria-labelledby="kit" className="mt-14 print:hidden">
            <h2 id="kit" className="font-serif text-h2 text-ink">
              What is in the kit
            </h2>
            {/* Lines of the register: each part's pictogram, its name over what it is for, an arrow. */}
            <ul className="mt-3 grid border-t border-mist sm:grid-cols-2 sm:gap-x-8">
              {KIT.map(({ href, title, body, Icon }) => (
                <li key={href} className="border-b border-mist">
                  <Link href={href} className="group flex min-h-[72px] items-center gap-4 py-3">
                    <Icon className="h-6 w-6 shrink-0 text-sage" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-base font-semibold leading-snug text-ink group-hover:text-pine">
                        {title}
                      </span>
                      <span className="mt-0.5 block text-sm leading-snug text-sage">{body}</span>
                    </span>
                    <IconArrow className="h-5 w-5 shrink-0 text-pine transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="steps" className="mt-14 print:hidden">
            <h2 id="steps" className="font-serif text-h2 text-ink">
              A clinic in three steps
            </h2>
            <ol className="mt-4 border-t border-mist">
              {STEPS.map((s, i) => (
                <li key={s.when} className="flex gap-4 border-b border-mist py-5">
                  <Num n={i + 1} />
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold leading-7 text-ink">{s.when}</h3>
                    <p className="mt-1 text-base leading-relaxed text-sage">{s.what}</p>
                    <div className="mt-2 flex flex-wrap gap-x-6">
                      {s.links.map((l) => (
                        <KitLink key={l.href} href={l.href}>
                          {l.label}
                        </KitLink>
                      ))}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section data-part="slide" aria-labelledby="slide" className="mt-16 print:mt-0">
            <div className="print:hidden">
              <h2 id="slide" className="font-serif text-h2 text-ink">
                The slide
              </h2>
              <p className="mt-2 text-base text-sage">
                For the screen in the prayer hall, or a projector. Open it on the computer connected to the screen.
              </p>
            </div>
            <KitSlide className="mt-6 overflow-hidden rounded-tile border border-mist print:mt-0 print:rounded-none print:border-0" />
            <div className="mt-4 flex flex-wrap gap-3 print:hidden">
              <Link href="/mosque-kit/slide" className="btn-ghost">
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
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold leading-7 text-ink">{p.title}</h3>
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
                  <h3 className="text-base font-semibold text-ink">{g.when}</h3>
                  <ul className="mt-3 space-y-3">
                    {g.items.map((t) => (
                      <li key={t} className="flex gap-3 text-base leading-relaxed text-ink">
                        {/* A box to tick with a pen: this part is for paper. */}
                        <span className="mt-1 h-5 w-5 shrink-0 rounded-[4px] border-[1.5px] border-sage" aria-hidden />
                        <span className="min-w-0">{t}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Part>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
