import type { Metadata } from "next";
import FastsHelper from "@/components/public/FastsHelper";
import EvidenceFor from "@/components/public/Evidence";
import ToolPage, { LinkedText, toolMetadata, type ToolPageCopy } from "@/components/public/ToolPage";
import { localePath, type Locale } from "@/i18n/config";
import { messagesFor } from "@/i18n/messages";

const PATH = "/fasts";

/** The page's words, folded sections and questions, in one language. */
function fastsCopy(locale: Locale): ToolPageCopy {
  const m = messagesFor(locale).fastsPage;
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
      { heading: m.when.title, body: <p>{m.when.body}</p> },
      { heading: m.years.title, body: <LinkedText text={m.years.body} href={to("/missed-years")} label={m.years.link} /> },
    ],
    next: [
      { href: to("/ramadan"), label: m.next.ramadan, icon: "ramadan" },
      { href: to("/my"), label: m.next.my, icon: "my" },
    ],
    faq: m.faq,
  };
}

export function fastsMetadata(locale: Locale): Metadata {
  return toolMetadata(fastsCopy(locale), locale);
}

/**
 * Fasts missed from past Ramadans: why, what follows, a count to make up,
 * and fidya and kaffarah worked out. The evidence is in English.
 */
export default function FastsView({ locale }: { locale: Locale }) {
  const all = messagesFor(locale);
  const m = all.fastsPage;
  const evidence = all.common.inEnglish;
  const why = [
    { title: m.why.makeUp, caseKey: "fasts-make-up" },
    { title: m.why.fidya, caseKey: "fidya" },
    { title: m.why.kaffarah, caseKey: "kaffarah" },
    { title: m.why.oath, caseKey: "oath" },
  ];
  return (
    <ToolPage copy={fastsCopy(locale)} locale={locale}>
      <div className="space-y-8">
        <FastsHelper locale={locale} words={m} />
        <div className="space-y-6">
          <h2 className="font-serif text-h2 text-ink">{m.why.title}</h2>
          {why.map(({ title, caseKey }) => (
            <div key={caseKey}>
              <h3 className="eyebrow">{title}</h3>
              <EvidenceFor caseKey={caseKey} suffix={evidence} />
            </div>
          ))}
        </div>
      </div>
    </ToolPage>
  );
}
