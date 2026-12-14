import type { Metadata } from "next";
import Link from "next/link";
import RamadanCountdown from "@/components/public/RamadanCountdown";
import TenNightsPlanner from "@/components/public/TenNightsPlanner";
import EvidenceFor from "@/components/public/Evidence";
import ToolPage, { toolMetadata, type ToolPageCopy } from "@/components/public/ToolPage";
import { IconBowl, IconCoins, IconYear } from "@/components/icons";
import { localePath, type Locale } from "@/i18n/config";
import { messagesFor } from "@/i18n/messages";

const PATH = "/ramadan";

/** A paragraph with one link in it, where its words have {link}. */
function withLink(text: string, href: string, label: string) {
  const [before, after = ""] = text.split("{link}");
  return (
    <p>
      {before}
      <Link href={href} className="text-pine hover:underline">
        {label}
      </Link>
      {after}
    </p>
  );
}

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
      { heading: m.zakat.title, body: withLink(m.zakat.body, to("/guide"), m.zakat.link) },
      { heading: m.nights.title, body: <p>{m.nights.body}</p> },
      { heading: m.fitr.title, body: withLink(m.fitr.body, to("/zakat-al-fitr"), m.fitr.link) },
      { heading: m.planOnly.title, body: <p>{m.planOnly.body}</p> },
    ],
    next: [
      { href: to("/guide"), label: m.steps.zakat, icon: "guide" },
      { href: to("/zakat-al-fitr"), label: m.steps.fitr, icon: "fitr" },
      // Missed fasts are in English only so far.
      { href: "/fasts", label: m.fasts + all.common.inEnglish, icon: "fasts" },
    ],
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
        <ol className="grid gap-3 sm:grid-cols-3">
          {steps.map(({ href, label, Icon }, i) => (
            <li key={href}>
              <Link
                href={href}
                className="card flex min-h-[72px] items-center gap-3 px-4 py-3 transition hover:border-pine"
              >
                <span
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-pine/30 bg-pine/5 text-pine"
                  aria-hidden
                >
                  <Icon className="h-6 w-6" />
                </span>
                <span>
                  <span className="block text-xs text-sage nums">{i + 1}</span>
                  <span className="block text-sm font-medium text-ink">{label}</span>
                </span>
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
