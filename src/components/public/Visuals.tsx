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
 * The eight groups who receive zakat (Quran 9:60), as a numbered list in the
 * register's lines: the number in Newsreader, a monoline pictogram, the
 * group's name; two columns on a wider screen. `label` is the same list as
 * one sentence, for screen readers.
 */
export function EightGroups({ title, groups, label }: { title: string; groups: readonly string[]; label: string }) {
  return (
    <section aria-labelledby="eight-groups">
      <h2 id="eight-groups" className="font-serif text-h2 text-ink">
        {title}
      </h2>
      <figure className="mt-3">
        <ol aria-label={label} className="grid grid-cols-1 border-t border-mist sm:grid-cols-2 sm:gap-x-8">
          {groups.map((group, i) => {
            const Icon = GROUP_ICONS[i] ?? IconOpenHand;
            return (
              <li key={group} className="flex min-h-[60px] items-center gap-4 border-b border-mist py-3">
                <span className="w-5 shrink-0 font-serif text-xl leading-none text-brassDeep nums" aria-hidden>
                  {i + 1}
                </span>
                <Icon className="h-6 w-6 shrink-0 text-sage" />
                <span className="min-w-0 text-base leading-snug text-ink">{group}</span>
              </li>
            );
          })}
        </ol>
        <figcaption className="mt-2 text-end text-sm text-sage nums" dir="ltr">
          (9:60)
        </figcaption>
      </figure>
    </section>
  );
}
