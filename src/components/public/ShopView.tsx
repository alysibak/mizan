import type { Metadata } from "next";
import ShopPlanner, { type ShopWords } from "@/components/public/ShopPlanner";
import EvidenceFor from "@/components/public/Evidence";
import ToolPage, { LinkedText, toolMetadata, type ToolPageCopy } from "@/components/public/ToolPage";
import { isLocalizedPath, localePath, type Locale } from "@/i18n/config";
import { messagesFor } from "@/i18n/messages";

const PATH = "/shop";

/** The page's words, folded sections and questions, in one language. */
function shopCopy(locale: Locale): ToolPageCopy {
  const all = messagesFor(locale);
  const m = all.shopPage;
  const to = (path: string) => localePath(locale, path);
  // The family page may still be in English; its link says so until it is not.
  const family = isLocalizedPath("/family");
  return {
    path: PATH,
    metaTitle: m.metaTitle,
    metaDescription: m.metaDescription,
    appName: m.appName,
    eyebrow: m.eyebrow,
    title: m.title,
    lede: m.lede,
    sections: [
      { heading: m.sameDay.title, body: <p>{m.sameDay.body}</p> },
      { heading: m.price.title, body: <p>{m.price.body}</p> },
      { heading: m.more.title, body: <LinkedText text={m.more.body} href={to("/guide")} label={m.more.link} /> },
    ],
    next: [
      { href: to("/give"), label: m.next.give, icon: "give" },
      {
        href: family ? to("/family") : "/family",
        label: family ? m.next.family : m.next.family + all.common.inEnglish,
        icon: "family",
      },
    ],
    faq: m.faq,
  };
}

export function shopMetadata(locale: Locale): Metadata {
  return toolMetadata(shopCopy(locale), locale);
}

/** The planner's words: its own, and the calculator's names for what else was counted. Plain data for the client. */
function shopWords(locale: Locale): ShopWords {
  const all = messagesFor(locale);
  return {
    ...all.shopPage.planner,
    calcFields: Object.fromEntries(Object.entries(all.calc.fields).map(([key, f]) => [key, f.label])),
    inCurrency: all.my.top.inCurrency,
  };
}

/** Zakat on a shop: what counts in pictures, then the shop's figures. The evidence is in English. */
export default function ShopView({ locale }: { locale: Locale }) {
  const all = messagesFor(locale);
  return (
    <ToolPage copy={shopCopy(locale)} locale={locale}>
      <div className="space-y-8">
        <ShopPlanner locale={locale} words={shopWords(locale)} />
        <div>
          <h2 className="font-serif text-xl text-ink">{all.shopPage.why}</h2>
          <EvidenceFor caseKey="business" suffix={all.common.inEnglish} />
        </div>
      </div>
    </ToolPage>
  );
}
