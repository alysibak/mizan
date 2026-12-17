import type { Metadata } from "next";
import Link from "next/link";
import QuizGame, { type QuizRound } from "@/components/public/QuizGame";
import ToolPage, { toolMetadata, type ToolPageCopy } from "@/components/public/ToolPage";
import { appliesItems } from "@/components/public/AppliesView";
import { whoItems } from "@/components/public/WhoCanReceive";
import { localePath, type Locale } from "@/i18n/config";
import { messagesFor } from "@/i18n/messages";

const PATH = "/quiz";

/** Questions with a clear yes or no in every language, mixing the two pages. */
const ROUNDS: { from: "applies" | "who"; key: string }[] = [
  { from: "applies", key: "home" },
  { from: "applies", key: "goals" },
  { from: "who", key: "parents" },
  { from: "applies", key: "car" },
  { from: "applies", key: "bullion" },
  { from: "who", key: "siblings" },
  { from: "applies", key: "business" },
  { from: "who", key: "wealthy" },
  { from: "applies", key: "gems" },
  { from: "who", key: "debt" },
];

/** "Every answer is the one on {applies} and {who}…", each title a link to its page. */
function SourceText({ text, pages }: { text: string; pages: Record<string, { href: string; title: string }> }) {
  return (
    <p>
      {text.split(/(\{applies\}|\{who\})/).map((part, i) => {
        const to = pages[part];
        return to ? (
          <Link key={i} href={to.href} className="text-pine hover:underline">
            {to.title}
          </Link>
        ) : (
          part
        );
      })}
    </p>
  );
}

/** The page's words, folded section and question, in one language. */
function quizCopy(locale: Locale): ToolPageCopy {
  const all = messagesFor(locale);
  const m = all.quizPage;
  const to = (path: string) => localePath(locale, path);
  const pages = {
    "{applies}": { href: to("/what-counts"), title: all.applies.title },
    "{who}": { href: to("/who-can-receive"), title: all.who.title },
  };
  return {
    path: PATH,
    metaTitle: m.metaTitle,
    metaDescription: m.metaDescription,
    appName: m.appName,
    eyebrow: m.eyebrow,
    title: m.title,
    lede: m.lede,
    sections: [{ heading: m.source.title, body: <SourceText text={m.source.body} pages={pages} /> }],
    next: [{ href: to("/guide"), label: m.next, icon: "start" }],
    faq: m.faq,
  };
}

export function quizMetadata(locale: Locale): Metadata {
  return toolMetadata(quizCopy(locale), locale);
}

/** The ten questions, with their answers from the two pages, in one language. */
function quizRounds(locale: Locale): QuizRound[] {
  const all = messagesFor(locale);
  const game = all.quizPage.game;
  const items = { applies: appliesItems(all.applies, locale), who: whoItems(all.who) };
  const pagePath = { applies: "/what-counts", who: "/who-can-receive" };
  return ROUNDS.map(({ from, key }) => {
    const item = items[from].find((i) => i.key === key)!;
    return {
      key,
      prompt: from === "applies" ? game.applies : game.who,
      missed: from === "applies" ? game.missedApplies : game.missedWho,
      label: item.label,
      yes: item.tone === "yes",
      verdict: item.verdict ?? "",
      answer: item.answer,
      href: `${localePath(locale, pagePath[from])}#${key}`,
    };
  });
}

/** Ten picture questions, one at a time, in the page's language. */
export default function QuizView({ locale }: { locale: Locale }) {
  return (
    <ToolPage copy={quizCopy(locale)} locale={locale}>
      <QuizGame locale={locale} rounds={quizRounds(locale)} words={messagesFor(locale).quizPage.game} />
    </ToolPage>
  );
}
