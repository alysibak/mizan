import type { Metadata } from "next";
import Link from "next/link";
import RamadanCountdown from "@/components/public/RamadanCountdown";
import TenNightsPlanner from "@/components/public/TenNightsPlanner";
import EvidenceFor from "@/components/public/Evidence";
import ToolPage, { LinkedText, toolMetadata, type ToolPageCopy } from "@/components/public/ToolPage";
import { IconArrow, IconBowl, IconCoins, IconYear } from "@/components/icons";
import { localePath, type Locale } from "@/i18n/config";
import { messagesFor } from "@/i18n/messages";

const PATH = "/ramadan";

/** The page's words, folded sections and questions, in one language. */
function ramadanCopy(locale: Locale): ToolPageCopy {
  const all = messagesFor(locale);
  const m = all.ramadanPage;
  const to = (path: string) => localePath(locale, path);
  return {
    path: PATH,
    metaTitle: m.metaTitle,
    metaDescription: m.metaDescription,
    appName: m.appName,
    eyebrow: m.eyebrow,
    title: m.title,
    lede: m.lede,
    sections: [
      { heading: m.zakat.title, body: <LinkedText text={m.zakat.body} href={to("/guide")} label={m.zakat.link} /> },
      { heading: m.nights.title, body: <p>{m.nights.body}</p> },
      { heading: m.fitr.title, body: <LinkedText text={m.fitr.body} href={to("/zakat-al-fitr")} label={m.fitr.link} /> },
      { heading: m.planOnly.title, body: <p>{m.planOnly.body}</p> },
    ],
    // Zakat and Zakat al-Fitr are already the page's own numbered steps.
    next: [{ href: to("/fasts"), label: m.fasts, icon: "fasts" }],
    faq: m.faq,
  };
}

export function ramadanMetadata(locale: Locale): Metadata {
  return toolMetadata(ramadanCopy(locale), locale);
}

/**
 * Ramadan giving in one place: how far off it is, then zakat, the last ten
 * nights and Zakat al-Fitr, in the order they come. The evidence is in English.
 */
export default function RamadanView({ locale }: { locale: Locale }) {
  const all = messagesFor(locale);
  const m = all.ramadanPage;
  const to = (path: string) => localePath(locale, path);
  const steps = [
    { href: to("/guide"), label: m.steps.zakat, Icon: IconCoins },
    { href: "#nights-title", label: m.steps.nights, Icon: IconYear },
    { href: to("/zakat-al-fitr"), label: m.steps.fitr, Icon: IconBowl },
  ];
  return (
    <ToolPage copy={ramadanCopy(locale)} locale={locale}>
      <div className="space-y-8">
        <RamadanCountdown m={all.ramadan} reminders={all.common.reminders} locale={locale} planLink={false} />
        {/* The three in the order they come, as lines: numbered, named, and an arrow. */}
        <ol className="divide-y divide-mist border-y border-mist">
          {steps.map(({ href, label, Icon }, i) => (
            <li key={href}>
              <Link href={href} className="group flex min-h-[64px] items-center gap-4 py-3">
                <span className="w-4 shrink-0 font-serif text-xl leading-none text-brassDeep nums" aria-hidden>
                  {i + 1}
                </span>
                <Icon className="h-6 w-6 shrink-0 text-sage" />
                <span className="flex-1 text-base font-semibold text-ink">{label}</span>
                <IconArrow className="h-5 w-5 shrink-0 text-pine transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
              </Link>
            </li>
          ))}
        </ol>
        <TenNightsPlanner locale={locale} words={m.planner} />
        <EvidenceFor caseKey="ramadan" suffix={all.common.inEnglish} />
      </div>
    </ToolPage>
  );
}
