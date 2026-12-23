import {
  IconBowl,
  IconBrokenChain,
  IconCollector,
  IconDome,
  IconHeart,
  IconOpenHand,
  IconReceipt,
  IconTraveller,
} from "@/components/icons";

/*
 * Pictures for people who would rather not read: drawings that say the same
 * in every language. Each carries its meaning in words for screen readers
 * (`label`), from the page's own text.
 */

const GROUP_ICONS = [
  IconBowl,
  IconOpenHand,
  IconCollector,
  IconHeart,
  IconBrokenChain,
  IconReceipt,
  IconDome,
  IconTraveller,
];

/**
 * The eight groups who receive zakat (Quran 9:60) as numbered picture tiles:
 * the number in Newsreader, a monoline pictogram, the group's name. `label`
 * is the same list as one sentence, for screen readers.
 */
export function EightGroups({ groups, label }: { groups: readonly string[]; label: string }) {
  return (
    <figure>
      <ol aria-label={label} className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {groups.map((group, i) => {
          const Icon = GROUP_ICONS[i] ?? IconOpenHand;
          return (
            <li key={group} className="flex min-h-[8.5rem] flex-col gap-3 rounded-tile border border-mist bg-surface p-4">
              <span className="flex items-start justify-between gap-2">
                <Icon className="h-8 w-8 shrink-0 text-pine" />
                <span className="font-serif text-xl leading-none text-brassDeep nums" aria-hidden>
                  {i + 1}
                </span>
              </span>
              <span className="mt-auto text-base leading-snug text-ink">{group}</span>
            </li>
          );
        })}
      </ol>
      <figcaption className="mt-2 text-end text-sm text-sage nums" dir="ltr">
        (9:60)
      </figcaption>
    </figure>
  );
}
