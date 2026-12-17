import type { Metadata } from "next";
import InterestHelper from "@/components/public/InterestHelper";
import EvidenceFor from "@/components/public/Evidence";
import ToolPage, { LinkedText, toolMetadata, type ToolPageCopy } from "@/components/public/ToolPage";
import { localePath, type Locale } from "@/i18n/config";
import { messagesFor } from "@/i18n/messages";

const PATH = "/interest";

/** The page's words, folded sections and questions, in one language. */
function interestCopy(locale: Locale): ToolPageCopy {
  const m = messagesFor(locale).interestPage;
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
      { heading: m.stop.title, body: <p>{m.stop.body}</p> },
      { heading: m.charges.title, body: <LinkedText text={m.charges.body} href={to("/guide")} label={m.charges.link} /> },
    ],
    next: [
      { href: to("/guide"), label: m.next.guide, icon: "guide" },
      { href: to("/give"), label: m.next.give, icon: "give" },
    ],
    faq: m.faq,
  };
}

export function interestMetadata(locale: Locale): Metadata {
  return toolMetadata(interestCopy(locale), locale);
}

/** Interest a bank paid: separated from your own money, given away, and left out of zakat. The evidence is in English. */
export default function InterestView({ locale }: { locale: Locale }) {
  const all = messagesFor(locale);
  const m = all.interestPage;
  return (
    <ToolPage copy={interestCopy(locale)} locale={locale}>
      <div className="space-y-8">
        <InterestHelper locale={locale} words={m.helper} />
        <div>
          <h2 className="font-serif text-xl text-ink">{m.why}</h2>
          <EvidenceFor caseKey="interest" suffix={all.common.inEnglish} />
        </div>
      </div>
    </ToolPage>
  );
}
