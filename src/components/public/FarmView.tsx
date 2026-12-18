import type { Metadata } from "next";
import FarmPlanner from "@/components/public/FarmPlanner";
import EvidenceFor from "@/components/public/Evidence";
import ToolPage, { LinkedText, toolMetadata, type ToolPageCopy } from "@/components/public/ToolPage";
import { localePath, type Locale } from "@/i18n/config";
import { messagesFor } from "@/i18n/messages";

const PATH = "/farm";

/** The page's words, folded sections and questions, in one language. */
function farmCopy(locale: Locale): ToolPageCopy {
  const m = messagesFor(locale).farmPage;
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
      { heading: m.harvest.title, body: <p>{m.harvest.body}</p> },
      { heading: m.animals.title, body: <p>{m.animals.body}</p> },
      {
        heading: m.notCovered.title,
        body: <LinkedText text={m.notCovered.body} href={to("/calculator")} label={m.notCovered.link} />,
      },
    ],
    next: [
      { href: to("/guide"), label: m.next.guide, icon: "guide" },
      { href: to("/give"), label: m.next.give, icon: "give" },
    ],
    faq: m.faq,
  };
}

export function farmMetadata(locale: Locale): Metadata {
  return toolMetadata(farmCopy(locale), locale);
}

/** Zakat on a farm: the harvest and the herds, each answered in pictures. The evidence is in English. */
export default function FarmView({ locale }: { locale: Locale }) {
  const all = messagesFor(locale);
  const m = all.farmPage;
  return (
    <ToolPage copy={farmCopy(locale)} locale={locale}>
      <div className="space-y-8">
        <FarmPlanner locale={locale} words={m.planner} />
        <div>
          <h2 className="font-serif text-xl text-ink">{m.why.harvest}</h2>
          <EvidenceFor caseKey="crops" suffix={all.common.inEnglish} />
        </div>
        <div>
          <h2 className="font-serif text-xl text-ink">{m.why.animals}</h2>
          <EvidenceFor caseKey="livestock" suffix={all.common.inEnglish} />
        </div>
      </div>
    </ToolPage>
  );
}
