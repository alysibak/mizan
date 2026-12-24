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
    <section className="card px-gutter py-5 sm:p-8" aria-labelledby="today-deed">
      <div className="flex items-start justify-between gap-4">
        <p className="eyebrow">{skip === 0 ? words.today : words.orThis}</p>
        {Icon ? <Icon className="h-10 w-10 shrink-0 text-sage" /> : null}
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
 * Every deed as a line of the register: its pictogram and its name, opening
 * to the words and where they are found.
 * `graded`: a scholar has checked the gradings, so each deed shows its strength.
 */
export function DeedCards({ words, graded = false }: { words: Words; graded?: boolean }) {
  return (
    <ul className="border-t border-mist">
      {DEEDS.map((d) => {
        const Icon = DEED_ICONS[d.key];
        const w = words.deeds[d.key];
        return (
          <li key={d.key} id={d.key} className="scroll-mt-20 border-b border-mist">
            <details className="group">
              <summary className="flex min-h-[64px] cursor-pointer list-none items-center gap-4 py-3 [&::-webkit-details-marker]:hidden">
                {Icon ? <Icon className="h-6 w-6 shrink-0 text-sage" /> : <span className="w-6 shrink-0" />}
                <span className="min-w-0 flex-1 text-base font-semibold leading-snug text-ink">{w.title}</span>
                {graded ? <TierTag tier={STRENGTH[d.strength].tier} /> : null}
                <IconChevron className="h-5 w-5 shrink-0 text-sage transition-transform duration-200 group-open:rotate-180" />
              </summary>
              <div className="pb-5 sm:ps-10">
                <p className="text-base leading-relaxed text-ink">{w.text}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-sage">{graded ? w.ref : withoutGrade(w.ref)}</p>
              </div>
            </details>
          </li>
        );
      })}
    </ul>
  );
}
