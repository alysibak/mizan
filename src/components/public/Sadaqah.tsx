"use client";

import { useState } from "react";
import {
  IconBalance,
  IconBeads,
  IconBook,
  IconBowl,
  IconChevron,
  IconDate,
  IconHeart,
  IconHourglass,
  IconOpenHand,
  IconPaw,
  IconRoad,
  IconSignpost,
  IconSmile,
  IconSpeech,
  IconSteps,
  IconSun,
  IconTree,
  IconUsers,
  IconWater,
} from "@/components/icons";
import { TierTag } from "@/components/public/Evidence";
import ShareButton, { type ShareLabels } from "@/components/public/ShareButton";
import { STRENGTH } from "@/content/evidence";
import { DEEDS, deedOfTheDay, withoutGrade } from "@/content/sadaqah";
import { useHydrated } from "@/lib/client-store";
import type { Messages } from "@/i18n/messages/en";

type Words = Messages["sadaqahPage"];

export const DEED_ICONS: Record<string, typeof IconSmile> = {
  smile: IconSmile,
  word: IconSpeech,
  road: IconRoad,
  help: IconOpenHand,
  peace: IconBalance,
  steps: IconSteps,
  dhikr: IconBeads,
  duha: IconSun,
  plant: IconTree,
  water: IconWater,
  guide: IconSignpost,
  family: IconUsers,
  food: IconBowl,
  harm: IconHeart,
  date: IconDate,
  respite: IconHourglass,
  teach: IconBook,
  animal: IconPaw,
};

/**
 * Today's deed, the same for everyone today, with another a tap away.
 * `graded`: a scholar has checked the gradings, so a source keeps its grade.
 */
export function TodaysDeed({
  words,
  share,
  path,
  graded = false,
}: {
  words: Words;
  share: ShareLabels;
  path: string;
  graded?: boolean;
}) {
  const hydrated = useHydrated();
  const [skip, setSkip] = useState(0);
  if (!hydrated) return <div className="card min-h-[16rem]" aria-hidden />;
  const today = deedOfTheDay(new Date());
  const deed = DEEDS[(DEEDS.indexOf(today) + skip) % DEEDS.length];
  const Icon = DEED_ICONS[deed.key];
  const w = words.deeds[deed.key];
  const ref = graded ? w.ref : withoutGrade(w.ref);
  return (
    <section className="card p-5 sm:p-8" aria-labelledby="today-deed">
      <div className="flex items-start justify-between gap-4">
        <p className="eyebrow">{skip === 0 ? words.today : words.orThis}</p>
        {Icon ? <Icon className="h-12 w-12 shrink-0 text-brassDeep" /> : null}
      </div>
      <h2 id="today-deed" className="mt-2 font-serif text-display-sm font-medium leading-tight text-ink sm:text-display" aria-live="polite">
        {w.title}
      </h2>
      <p className="mt-3 max-w-xl text-base leading-relaxed text-ink">{w.text}</p>
      <p className="mt-2 text-sm text-sage">{ref}</p>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button type="button" className="btn-ghost px-5" onClick={() => setSkip((s) => s + 1)}>
          {words.another}
        </button>
        <ShareButton label={words.share} text={`${w.title}: ${w.text} (${ref})`} path={path} labels={share} />
      </div>
    </section>
  );
}

/**
 * Every deed as a picture card that opens to its source.
 * `graded`: a scholar has checked the gradings, so each deed shows its strength.
 */
export function DeedCards({ words, graded = false }: { words: Words; graded?: boolean }) {
  return (
    <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
      {DEEDS.map((d) => {
        const Icon = DEED_ICONS[d.key];
        const w = words.deeds[d.key];
        return (
          <li key={d.key} id={d.key}>
            {/* A picture tile, as the guide's, that opens to the words and where they are found. */}
            <details className="group h-full rounded-tile border border-mist bg-surface p-4 transition-colors hover:border-edge open:border-edge">
              <summary className="flex min-h-[6.5rem] cursor-pointer list-none flex-col justify-between gap-3 [&::-webkit-details-marker]:hidden">
                <span className="flex items-start justify-between gap-2">
                  {Icon ? <Icon className="h-8 w-8 shrink-0 text-pine" /> : <span />}
                  <IconChevron className="h-4 w-4 shrink-0 text-sage transition-transform group-open:rotate-180" />
                </span>
                <span className="text-base font-medium leading-snug text-ink">{w.title}</span>
                {graded ? <TierTag tier={STRENGTH[d.strength].tier} /> : null}
              </summary>
              <div className="mt-3 border-t border-mist pt-3">
                <p className="text-sm leading-relaxed text-ink">{w.text}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-sage">{graded ? w.ref : withoutGrade(w.ref)}</p>
              </div>
            </details>
          </li>
        );
      })}
    </ul>
  );
}
