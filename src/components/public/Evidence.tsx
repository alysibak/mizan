import {
  EVIDENCE,
  STRENGTH,
  TIER_LABEL,
  type Evidence as EvidenceItem,
  type Tier,
} from "@/content/evidence";
import { IconChevron } from "@/components/icons";
import { gradesReview } from "@/lib/review";

/**
 * Whether to show how strong each piece of evidence is. Not until a named
 * scholar has checked the gradings (GRADES_REVIEWED_BY): an unchecked "Strong"
 * or "Weak" would speak with an authority Mizan does not have.
 */
function graded(): boolean {
  return gradesReview() !== null;
}

const TIER_CLASS: Record<Tier, string> = {
  strong: "border-pine bg-pine text-surface",
  sound: "border-pine/60 text-pine",
  maybe: "border-dashed border-brass text-brassDeep",
};

/** "Strong", "Sound", or "Maybe", as a small coloured tag. */
export function TierTag({ tier, count }: { tier: Tier; count?: number }) {
  return (
    <span
      className={
        "inline-flex shrink-0 items-center gap-1 rounded-[4px] border px-1.5 py-0.5 text-sm font-medium leading-tight " + TIER_CLASS[tier]
      }
    >
      {TIER_LABEL[tier]}
      {count && count > 1 ? <span className="nums">×{count}</span> : null}
    </span>
  );
}

function Item({ e, showGrade }: { e: EvidenceItem; showGrade: boolean }) {
  const { label, tier } = STRENGTH[e.strength];
  return (
    <li className="flex items-start gap-3">
      {showGrade ? (
        <span className="mt-0.5 w-[4.5rem] shrink-0">
          <TierTag tier={tier} />
        </span>
      ) : null}
      <div className="min-w-0">
        <p className="text-sm leading-relaxed text-ink">{e.text}</p>
        <p className="mt-0.5 text-sm leading-relaxed text-sage">
          {/* The Quran and the two Sahihs name themselves in the reference. */}
          {!showGrade || e.strength === "quran" || e.strength === "agreed" ? e.ref : `${label} · ${e.ref}`}
        </p>
      </div>
    </li>
  );
}

/** Every piece of evidence for an answer, in its own views too. */
function allOf(key: string): EvidenceItem[] {
  const data = EVIDENCE[key];
  if (!data) return [];
  return [...data.evidence, ...(data.views ?? []).flatMap((v) => v.evidence)];
}

/**
 * The evidence behind one answer, folded: the summary shows how strong it is
 * (Strong ×2 · Maybe ×1) once the gradings are reviewed, or how many sources
 * until then, and a tap opens each proof with its source, and each scholarly
 * view with its own. `suffix` marks it as English on pages in other
 * languages.
 */
export default function EvidenceFor({ caseKey, suffix = "" }: { caseKey: string; suffix?: string }) {
  const data = EVIDENCE[caseKey];
  if (!data) return null;
  const showGrade = graded();
  const items = new Set(allOf(caseKey));
  const counts = new Map<Tier, number>();
  for (const e of items) {
    const tier = STRENGTH[e.strength].tier;
    counts.set(tier, (counts.get(tier) ?? 0) + 1);
  }
  const tiers = showGrade ? (["strong", "sound", "maybe"] as const).filter((t) => counts.has(t)) : [];
  return (
    // Folded as every other aside is: a brass rule, and a chevron that turns.
    <details className="group/ev mt-4 border-s-2 border-brass/60 ps-3">
      <summary className="flex min-h-[44px] cursor-pointer list-none flex-wrap items-center gap-x-2 gap-y-1 py-1.5 [&::-webkit-details-marker]:hidden">
        <span className="text-sm font-semibold text-pine">
          Evidence{suffix}
        </span>
        {tiers.map((t) => (
          <TierTag key={t} tier={t} count={counts.get(t)} />
        ))}
        {showGrade ? null : (
          <span className="text-sm text-sage nums">
            {items.size} {items.size === 1 ? "source" : "sources"}
          </span>
        )}
        {data.views?.length ? (
          <span className="text-sm text-sage nums">· {data.views.length} views</span>
        ) : null}
        <IconChevron className="h-4 w-4 shrink-0 text-pine transition-transform group-open/ev:rotate-180" />
      </summary>
      {/* The sources are in English on every page: set as English, so its
          full stops and brackets fall in place on a right-to-left page. */}
      <div className="in-english space-y-4 pb-3 pt-2" lang="en" dir="ltr">
        {data.evidence.length ? (
          <ul className="space-y-3">
            {data.evidence.map((e) => (
              <Item key={e.text} e={e} showGrade={showGrade} />
            ))}
          </ul>
        ) : null}
        {data.views?.length ? (
          <div>
            <p className="text-sm font-medium text-brassDeep">Where scholars differ{suffix}</p>
            <ol className="mt-2 space-y-3">
              {data.views.map((v) => (
                <li key={v.who} className="border-s-2 border-brass/60 ps-3">
                  <p className="text-sm font-medium text-ink">{v.who}</p>
                  <p className="text-sm leading-relaxed text-sage">{v.says}</p>
                  {v.evidence.length ? (
                    <ul className="mt-2 space-y-2">
                      {v.evidence.map((e) => (
                        <Item key={e.text} e={e} showGrade={showGrade} />
                      ))}
                    </ul>
                  ) : null}
                </li>
              ))}
            </ol>
          </div>
        ) : null}
      </div>
    </details>
  );
}

/**
 * What the three tags mean, once per page; until the gradings are reviewed,
 * why there are none.
 */
export function EvidenceKey({ suffix = "" }: { suffix?: string }) {
  const review = gradesReview();
  if (!review) {
    return (
      <p className="in-english text-sm leading-relaxed text-sage" lang="en" dir="ltr">
        <span className="font-medium text-ink">The evidence{suffix}:</span> each answer shows its sources. How strong
        each hadith is will be shown once a scholar has checked the gradings.
      </p>
    );
  }
  return (
    <div className="in-english flex flex-wrap items-center gap-x-4 gap-y-2 text-sm leading-relaxed text-sage" lang="en" dir="ltr">
      <span className="font-medium text-ink">
        How strong the evidence is{suffix}, as checked by {review.by}:
      </span>
      <span className="flex items-center gap-1.5">
        <TierTag tier="strong" /> Quran, Bukhari and Muslim, or all scholars agree
      </span>
      <span className="flex items-center gap-1.5">
        <TierTag tier="sound" /> other sound hadith, the Companions
      </span>
      <span className="flex items-center gap-1.5">
        <TierTag tier="maybe" /> weak or disputed hadith, scholars’ reasoning
      </span>
    </div>
  );
}
