"use client";

import { useState } from "react";
import {
  IconBangle,
  IconBracelet,
  IconChain,
  IconEarrings,
  IconGoldCoin,
  IconNecklace,
  IconNosePin,
  IconRing,
} from "@/components/icons";
import { GOLD_PIECES, MAX_PIECES, inUnit, piecesGrams, type GoldPieceKey } from "@/lib/gold-pieces";
import { fmt } from "@/i18n/config";
import type { Messages } from "@/i18n/messages/en";

const ICON: Record<GoldPieceKey, typeof IconRing> = {
  ring: IconRing,
  earrings: IconEarrings,
  nosePin: IconNosePin,
  chain: IconChain,
  bracelet: IconBracelet,
  bangle: IconBangle,
  necklace: IconNecklace,
  coin: IconGoldCoin,
};

/**
 * For someone who does not know what their gold weighs: tap the pieces they
 * have, see a rough total from typical weights, and use it as the weight.
 * Clearly an estimate, with a nudge to have the pieces weighed.
 */
export default function GoldPicker({
  m,
  unit,
  unitLabel,
  onUse,
}: {
  m: Messages["guide"]["picker"];
  unit: "g" | "tola";
  /** "g" or "tola", as written after a number. */
  unitLabel: string;
  onUse: (weight: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [counts, setCounts] = useState<Partial<Record<GoldPieceKey, number>>>({});
  const grams = piecesGrams(counts);
  const shown = `${inUnit(grams, unit)} ${unitLabel}`;

  function change(key: GoldPieceKey, by: number) {
    setCounts((old) => ({ ...old, [key]: Math.max(0, Math.min(MAX_PIECES, (old[key] ?? 0) + by)) }));
  }

  if (!open) {
    return (
      <button
        type="button"
        className="inline-flex min-h-[44px] items-center text-label font-semibold text-pine underline decoration-pine/40 decoration-1 underline-offset-[0.25em] hover:decoration-pine"
        onClick={() => setOpen(true)}
      >
        {m.dontKnow}
      </button>
    );
  }

  // The pieces as lines of a list: the picture and a typical weight, then
  // how many, with − and + at the end.
  return (
    <section className="rounded-card border border-mist bg-surface" aria-label={m.title}>
      <p className="px-4 pb-1 pt-4 text-label font-semibold text-ink">{m.title}</p>
      <ul className="divide-y divide-mist">
        {GOLD_PIECES.map(({ key, grams: each }) => {
          const Icon = ICON[key];
          const name = m.items[key];
          const n = counts[key] ?? 0;
          return (
            <li key={key} className="flex min-h-[64px] items-center gap-3 px-4 py-2">
              {/* Tapping the picture adds one too; the + button is the keyboard's way. */}
              <div className="flex min-w-0 flex-1 cursor-pointer items-center gap-3" onClick={() => change(key, 1)}>
                <Icon className={"h-7 w-7 shrink-0 " + (n > 0 ? "text-brassDeep" : "text-sage")} />
                <span className="min-w-0">
                  <span className="block text-base leading-snug text-ink">{name}</span>
                  <span className="block text-sm text-sage nums">
                    ~{inUnit(each, unit)} {unitLabel}
                  </span>
                </span>
              </div>
              <div className="flex shrink-0 items-center">
                <button
                  type="button"
                  className="flex h-11 w-11 items-center justify-center rounded-control border border-mist text-xl text-ink transition-colors hover:border-edge disabled:opacity-35"
                  onClick={() => change(key, -1)}
                  disabled={n === 0}
                  aria-label={fmt(m.remove, { item: name })}
                >
                  −
                </button>
                <span
                  className={"w-9 text-center font-serif text-xl nums " + (n > 0 ? "text-ink" : "text-sage")}
                  aria-live="polite"
                >
                  {n}
                </span>
                <button
                  type="button"
                  className="flex h-11 w-11 items-center justify-center rounded-control border border-pine/40 text-xl text-pine transition-colors hover:border-pine"
                  onClick={() => change(key, 1)}
                  aria-label={fmt(m.add, { item: name })}
                >
                  +
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-mist px-4 py-4">
        <div className="min-w-0 flex-1 basis-56">
          <p className="text-base text-ink nums" aria-live="polite">
            {fmt(m.estimate, { weight: shown })}
          </p>
          <p className="mt-0.5 text-sm text-sage">{m.hint}</p>
        </div>
        {/* A second button, not the screen's main one: Next stays that. */}
        <button
          type="button"
          className="btn-ghost px-5"
          disabled={grams === 0}
          onClick={() => {
            onUse(inUnit(grams, unit));
            setOpen(false);
          }}
        >
          {m.use}
        </button>
      </div>
    </section>
  );
}
