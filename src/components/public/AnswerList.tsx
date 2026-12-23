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

const TONE: Record<Tone, string> = {
  yes: "border-gain/50 text-gain",
  no: "border-danger/40 text-danger",
  mixed: "border-brass/60 text-brassDeep",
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
            {/* The short answers line up on the right, so they can be read down
                the list at a glance. A question too long to share its line keeps
                the whole width, and its answer drops underneath, still on the
                right, rather than squeezing the question a word to a line. */}
            <summary className="flex min-h-[52px] cursor-pointer list-none items-center gap-3 py-3 [&::-webkit-details-marker]:hidden">
              {item.icon && ANSWER_ICONS[item.icon] ? <AnswerIcon name={item.icon} /> : null}
              <span className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-x-3 gap-y-1">
                <span className="me-auto text-base font-medium text-ink">{item.label}</span>
                {item.verdict ? (
                  <span className={"rounded-[4px] border px-2 py-0.5 text-sm font-semibold " + TONE[item.tone ?? "mixed"]}>
                    {item.verdict}
                  </span>
                ) : null}
              </span>
              <IconChevron className="h-5 w-5 shrink-0 text-sage transition-transform duration-200 group-open:rotate-180" />
            </summary>
            <div className="pb-4">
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
  return <Icon className="h-7 w-7 shrink-0 text-pine" />;
}
