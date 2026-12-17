"use client";

import { useState } from "react";
import {
  IconBalance,
  IconBeads,
  IconBook,
  IconBowl,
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
    <section className="card border-brass/50 p-5 text-center sm:p-8" aria-labelledby="today-deed">
      <p className="eyebrow">{skip === 0 ? words.today : words.orThis}</p>
      <span className="mx-auto mt-4 flex h-24 w-24 items-center justify-center rounded-full border border-brass/50 bg-brass/10 text-brassDeep" aria-hidden>
        {Icon ? <Icon className="h-12 w-12" /> : null}
      </span>
      <h2 id="today-deed" className="mt-4 font-serif text-3xl leading-tight text-ink" aria-live="polite">
        {w.title}
      </h2>
      <p className="mx-auto mt-3 max-w-md text-base leading-relaxed text-sage">{w.text}</p>
      <p className="mt-1 text-xs text-sage">{ref}</p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        <button type="button" className="btn-ghost px-5 py-2.5" onClick={() => setSkip((s) => s + 1)}>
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
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {DEEDS.map((d) => {
        const Icon = DEED_ICONS[d.key];
        const w = words.deeds[d.key];
        return (
          <li key={d.key} id={d.key}>
            <details className="group card h-full p-3">
              <summary className="flex cursor-pointer list-none flex-col items-center gap-2 text-center [&::-webkit-details-marker]:hidden">
                <span className="flex h-14 w-14 items-center justify-center rounded-full border border-pine/30 bg-pine/5 text-pine" aria-hidden>
                  {Icon ? <Icon className="h-8 w-8" /> : null}
                </span>
                <span className="text-sm font-medium leading-snug text-ink">{w.title}</span>
                {graded ? <TierTag tier={STRENGTH[d.strength].tier} /> : null}
              </summary>
              <div className="mt-3 border-t border-mist pt-3 text-start">
                <p className="text-sm leading-relaxed text-ink">{w.text}</p>
                <p className="mt-1 text-xs leading-relaxed text-sage">{graded ? w.ref : withoutGrade(w.ref)}</p>
              </div>
            </details>
          </li>
        );
      })}
    </ul>
  );
}
