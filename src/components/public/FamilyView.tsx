import type { Metadata } from "next";
import FamilyPlanner, { type FamilyWords } from "@/components/public/FamilyPlanner";
import ToolPage, { LinkedText, toolMetadata, type ToolPageCopy } from "@/components/public/ToolPage";
import { localePath, type Locale } from "@/i18n/config";
import { messagesFor } from "@/i18n/messages";

const PATH = "/family";

/** The page's words, folded sections and questions, in one language. */
function familyCopy(locale: Locale): ToolPageCopy {
  const m = messagesFor(locale).familyPage;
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
      { heading: m.why.title, body: <p>{m.why.body}</p> },
      { heading: m.whose.title, body: <p>{m.whose.body}</p> },
      { heading: m.paying.title, body: <LinkedText text={m.paying.body} href={to("/guide")} label={m.paying.link} /> },
    ],
    next: [
      { href: to("/guide"), label: m.next.guide, icon: "guide" },
      { href: to("/give"), label: m.next.give, icon: "give" },
    ],
    faq: m.faq,
  };
}

export function familyMetadata(locale: Locale): Metadata {
  return toolMetadata(familyCopy(locale), locale);
}

/** The planner's words, with the calculator's name for a karat and its balance line's. Plain data for the client. */
function familyWords(locale: Locale): FamilyWords {
  const all = messagesFor(locale);
  return { ...all.familyPage.planner, karatOption: all.calc.karat, above: all.calc.balanceAbove };
}

/** Zakat for a household, one person at a time. */
export default function FamilyView({ locale }: { locale: Locale }) {
  return (
    <ToolPage copy={familyCopy(locale)} locale={locale}>
      <FamilyPlanner locale={locale} words={familyWords(locale)} />
    </ToolPage>
  );
}
