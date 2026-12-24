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
 * The eight groups who receive zakat (Quran 9:60) as numbered picture cards.
 * `label` is the same list as one sentence, for screen readers.
 */
export function EightGroups({ groups, label }: { groups: readonly string[]; label: string }) {
  return (
    <figure>
      <ol aria-label={label} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {groups.map((group, i) => {
          const Icon = GROUP_ICONS[i] ?? IconOpenHand;
          return (
            <li
              key={group}
              className="relative flex flex-col items-center gap-2 border border-pine/25 bg-pine/5 px-3 pb-4 pt-5 text-center"
            >
              <span
                className="absolute start-2 top-2 flex h-6 w-6 items-center justify-center rounded-full border border-pine/40 text-xs font-medium text-pine nums"
                aria-hidden
              >
                {i + 1}
              </span>
              <Icon className="h-10 w-10 text-pine" />
              <span className="text-sm leading-snug text-ink">{group}</span>
            </li>
          );
        })}
      </ol>
      <figcaption className="mt-2 text-end text-xs text-sage nums" dir="ltr">
        (9:60)
      </figcaption>
    </figure>
  );
}
