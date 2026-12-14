import type { Metadata } from "next";
import Link from "next/link";
import { CharityQuestions, NearFirst } from "@/components/public/GiveGuide";
import EvidenceFor from "@/components/public/Evidence";
import ToolPage, { toolMetadata, type ToolPageCopy } from "@/components/public/ToolPage";
import { localePath, type Locale } from "@/i18n/config";
import { messagesFor } from "@/i18n/messages";

const PATH = "/give";

/** The page's words, folded sections and questions, in one language. */
function giveCopy(locale: Locale): ToolPageCopy {
  const all = messagesFor(locale);
  const m = all.give;
  const to = (path: string) => localePath(locale, path);
  const [before, after = ""] = m.eight.check.split("{link}");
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
        heading: m.eight.title,
        body: (
          <p>
            {m.eight.body} {before}
            <Link href={to("/who-can-receive")} className="text-pine hover:underline">
              {all.who.title}
            </Link>
            {after}
          </p>
        ),
      },
      {
        heading: m.law.title,
        body: (
          <ul className="space-y-3">
            {m.law.places.map((p) => (
              <li key={p.name}>
                <strong className="block text-ink">{p.name}</strong>
                {p.text}
              </li>
            ))}
          </ul>
        ),
      },
    ],
    next: [
      { href: to("/who-can-receive"), label: m.next.who, icon: "who" },
      // Charity without money is in English only so far.
      { href: "/sadaqah", label: m.next.sadaqah + all.common.inEnglish, icon: "sadaqah" },
    ],
    faq: m.faq,
  };
}

export function giveMetadata(locale: Locale): Metadata {
  return toolMetadata(giveCopy(locale), locale);
}

/**
 * Where to give zakat, once it is worked out: who first, six questions for a
 * charity, and why to give quietly and soon. The evidence is in English.
 */
export default function GiveView({ locale }: { locale: Locale }) {
  const all = messagesFor(locale);
  const m = all.give;
  const evidence = all.common.inEnglish;
  return (
    <ToolPage copy={giveCopy(locale)} locale={locale}>
      <div className="space-y-10">
        <section aria-labelledby="near">
          <h2 id="near" className="font-serif text-2xl text-ink">
            {m.near.title}
          </h2>
          <p className="mt-1 text-sm text-sage">{m.near.lede}</p>
          <div className="mt-4">
            <NearFirst steps={m.near.steps} />
          </div>
          <EvidenceFor caseKey="giveNear" suffix={evidence} />
        </section>

        <section aria-labelledby="ask-charity">
          <h2 id="ask-charity" className="font-serif text-2xl text-ink">
            {m.charity.title}
          </h2>
          <p className="mt-1 text-sm text-sage">{m.charity.lede}</p>
          <div className="mt-4">
            <CharityQuestions words={m.charity} />
          </div>
        </section>

        <section aria-labelledby="quietly">
          <h2 id="quietly" className="font-serif text-2xl text-ink">
            {m.quietly.title}
          </h2>
          <p className="mt-1 text-base leading-relaxed text-sage">{m.quietly.body}</p>
          <EvidenceFor caseKey="giveQuietly" suffix={evidence} />
        </section>

        <section aria-labelledby="soon">
          <h2 id="soon" className="font-serif text-2xl text-ink">
            {m.soon.title}
          </h2>
          <p className="mt-1 text-base leading-relaxed text-sage">{m.soon.body}</p>
          <EvidenceFor caseKey="giveSoon" suffix={evidence} />
        </section>
      </div>
    </ToolPage>
  );
}
