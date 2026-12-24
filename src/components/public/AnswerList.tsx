import Link from "next/link";
import OpenFromHash from "@/components/OpenFromHash";
import ReadAloud from "@/components/ReadAloud";
import ShareButton, { type ShareLabels } from "@/components/public/ShareButton";
import { ANSWER_ICONS } from "@/components/public/answerIcons";
import EvidenceFor from "@/components/public/Evidence";
import { IconChevron } from "@/components/icons";

export type Tone = "yes" | "no" | "mixed";

export interface AnswerItem {
  key: string;
  label: string;
  /** The short answer, when there is one ("Yes", "Scholars differ"). */
  verdict?: string;
  tone?: Tone;
  answer: string;
  /** The page the answer comes from, when listed away from it. */
  page?: { href: string; label: string };
  /** A key in ANSWER_ICONS: the picture shown beside the question. */
  icon?: string;
  /** A key in EVIDENCE: the proofs behind the answer, folded under it. */
  evidence?: string;
}

/** The short answer's colour: it is the status that matters on these pages. */
const TONE: Record<Tone, string> = {
  yes: "text-gain",
  no: "text-danger",
  mixed: "text-brassDeep",
};

/**
 * Questions with the short answer in view and the reason a tap away. Works
 * without scripts, and reads aloud where the device has a voice for the language.
 */
export default function AnswerList({
  items,
  lang,
  listen,
  stop,
  more,
  share,
  evidenceSuffix = "",
}: {
  items: AnswerItem[];
  lang: string;
  listen: string;
  stop: string;
  /** Words before the link to an answer's own page. */
  more?: string;
  /** A share button on each answer, linking to `path#key` (or the answer's own page). */
  share?: { label: string; labels: ShareLabels; path: string };
  /** Marks the evidence as English on pages in other languages. */
  evidenceSuffix?: string;
}) {
  return (
    <ul className="divide-y divide-mist border-y border-mist">
      <OpenFromHash />
      {items.map((item) => (
        <li key={item.key} id={item.key} className="scroll-mt-20">
          <details className="group">
            {/* A line of the register: the pictogram, the question, and under
                it the short answer in its colour, so the answers can be read
                down the list at a glance without opening any. */}
            <summary className="flex min-h-[64px] cursor-pointer list-none items-center gap-4 py-3 [&::-webkit-details-marker]:hidden">
              {item.icon && ANSWER_ICONS[item.icon] ? <AnswerIcon name={item.icon} /> : null}
              <span className="min-w-0 flex-1">
                <span className="block text-base font-semibold leading-snug text-ink">{item.label}</span>
                {item.verdict ? (
                  <span className={"mt-0.5 block text-label font-semibold " + TONE[item.tone ?? "mixed"]}>{item.verdict}</span>
                ) : null}
              </span>
              <IconChevron className="h-5 w-5 shrink-0 text-sage transition-transform duration-200 group-open:rotate-180" />
            </summary>
            {/* The answer, under the question's words on a wider screen. */}
            <div className={"pb-5" + (item.icon && ANSWER_ICONS[item.icon] ? " sm:ps-10" : "")}>
              <p className="text-base leading-relaxed text-sage">{item.answer}</p>
              {item.evidence ? <EvidenceFor caseKey={item.evidence} suffix={evidenceSuffix} /> : null}
              {item.page ? (
                <p className="mt-2 text-sm text-sage">
                  {more}{" "}
                  <Link href={item.page.href} className="font-semibold text-pine underline decoration-pine/40 underline-offset-4 hover:decoration-pine">
                    {item.page.label}
                  </Link>
                </p>
              ) : null}
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <ReadAloud
                  text={[item.label, item.verdict, item.answer].filter(Boolean).join(". ")}
                  lang={lang}
                  listen={listen}
                  stop={stop}
                />
                {share ? (
                  <ShareButton
                    label={share.label}
                    text={`${item.label}${/[?؟]$/.test(item.label) ? "" : ":"} ${item.answer}`}
                    path={item.page?.href ?? `${share.path}#${item.key}`}
                    labels={share.labels}
                  />
                ) : null}
              </div>
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}

/** The question's pictogram: a monoline drawing on the page, never on a disc. */
function AnswerIcon({ name }: { name: string }) {
  const Icon = ANSWER_ICONS[name];
  return <Icon className="h-6 w-6 shrink-0 text-sage" />;
}
