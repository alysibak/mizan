import type { Metadata } from "next";
import DebtsHelper from "@/components/public/DebtsHelper";
import EvidenceFor from "@/components/public/Evidence";
import ToolPage, { toolMetadata, type ToolPageCopy } from "@/components/public/ToolPage";
import { fmt, localePath, type Locale } from "@/i18n/config";
import { messagesFor } from "@/i18n/messages";

const PATH = "/debts";

/** The page's words, folded sections and questions, in one language. The evidence is in English. */
function debtsCopy(locale: Locale): ToolPageCopy {
  const all = messagesFor(locale);
  const m = all.debtsPage;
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
      {
        heading: m.why.title,
        body: (
          <>
            <p>{m.why.body}</p>
            <EvidenceFor caseKey="write-debts" suffix={all.common.inEnglish} />
          </>
        ),
      },
      {
        heading: m.hardship.title,
        body: (
          <>
            <p>{fmt(m.hardship.body, { forgive: m.helper.forgive })}</p>
            <EvidenceFor caseKey="forgive-debt" suffix={all.common.inEnglish} />
          </>
        ),
      },
    ],
    next: [
      { href: to("/guide"), label: m.next.guide, icon: "guide" },
      { href: to("/my"), label: all.my.nav, icon: "my" },
    ],
    faq: m.faq,
  };
}

export function debtsMetadata(locale: Locale): Metadata {
  return toolMetadata(debtsCopy(locale), locale);
}

/** Money lent and borrowed: written down in seconds, kept on the phone, sent on if the visitor chooses. */
export default function DebtsView({ locale }: { locale: Locale }) {
  const { common, debtsPage } = messagesFor(locale);
  return (
    <ToolPage copy={debtsCopy(locale)} locale={locale}>
      <DebtsHelper share={common.share} words={debtsPage.helper} locale={locale} fileLabel={common.reminders.file} />
    </ToolPage>
  );
}
