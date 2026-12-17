import type { Metadata } from "next";
import { DeedCards, TodaysDeed } from "@/components/public/Sadaqah";
import { EvidenceKey } from "@/components/public/Evidence";
import ToolPage, { LinkedText, toolMetadata, type ToolPageCopy } from "@/components/public/ToolPage";
import { gradesReview } from "@/lib/review";
import { localePath, type Locale } from "@/i18n/config";
import { messagesFor } from "@/i18n/messages";

const PATH = "/sadaqah";

/** The page's words, folded section and questions, in one language. */
function sadaqahCopy(locale: Locale): ToolPageCopy {
  const all = messagesFor(locale);
  const m = all.sadaqahPage;
  const to = (path: string) => localePath(locale, path);
  return {
    path: PATH,
    metaTitle: m.metaTitle,
    metaDescription: m.metaDescription,
    appName: m.appName,
    eyebrow: m.eyebrow,
    title: m.title,
    lede: m.lede,
    sections: [{ heading: m.zakat.title, body: <LinkedText text={m.zakat.body} href={to("/guide")} label={m.zakat.link} /> }],
    next: [
      { href: to("/guide"), label: m.next.guide, icon: "start" },
      // The quiz is in English only so far.
      { href: "/quiz", label: m.next.quiz + all.common.inEnglish, icon: "quiz" },
    ],
    faq: m.faq,
  };
}

export function sadaqahMetadata(locale: Locale): Metadata {
  return toolMetadata(sadaqahCopy(locale), locale);
}

/**
 * Charity that costs no money: one deed for today, and every deed with the
 * words it comes from and where they are found, in the page's language.
 */
export default function SadaqahView({ locale }: { locale: Locale }) {
  const all = messagesFor(locale);
  const m = all.sadaqahPage;
  const graded = gradesReview() !== null;
  return (
    <ToolPage copy={sadaqahCopy(locale)} locale={locale}>
      <div className="space-y-8">
        <TodaysDeed words={m} share={all.common.share} path={localePath(locale, PATH)} graded={graded} />
        {/* Sadaqah is given and forgotten: nothing here counts or keeps it. */}
        <p className="border-s-2 border-brass ps-4 text-base leading-relaxed text-ink">
          {m.letGo.text}
          <span className="block text-sm text-sage">{m.letGo.ref}</span>
        </p>
        <div>
          <h2 className="font-serif text-2xl text-ink">{m.allTitle}</h2>
          <p className="mt-1 text-sm text-sage">{m.allLede}</p>
          <div className="mt-3">
            {/* The key to the gradings is in English; until there are gradings, a line says so. */}
            {locale === "en" || graded ? (
              <EvidenceKey suffix={all.common.inEnglish} />
            ) : (
              <p className="text-xs leading-relaxed text-sage">{m.sourcesNote}</p>
            )}
          </div>
          <div className="mt-4">
            <DeedCards words={m} graded={graded} />
          </div>
        </div>
      </div>
    </ToolPage>
  );
}
