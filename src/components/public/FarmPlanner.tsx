"use client";

import { useId } from "react";
import Link from "next/link";
import { IconCamel, IconCow, IconGoat, IconPump, IconRain, IconSack } from "@/components/icons";
import Bold from "@/components/public/Bold";
import { AmountWords } from "@/components/ZakatCalculator";
import { LOCALE_INFO, counted, fmt, localePath, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages/en";
import { decimalMarkFor, parseAmount, withDecimalMark } from "@/lib/calculator";
import {
  CROP_NISAB_KG,
  FARM_KEY,
  HERD_NISAB,
  HERD_STEPS,
  MAUND_KG,
  cropZakat,
  herdStep,
  herdZakat,
  parseFarm,
  type Due,
  type FarmState,
  type Given,
  type Herd,
  type Watering,
} from "@/lib/farm";
import { amountInWords } from "@/lib/number-words";
import { useStoredState } from "@/lib/client-store";

/** The planner's words in one language. */
export type FarmWords = Messages["farmPage"]["planner"];

const WATERING: { key: Watering; Icon: typeof IconRain }[] = [
  { key: "rain", Icon: IconRain },
  { key: "irrigated", Icon: IconPump },
  { key: "both", Icon: IconRain },
];

/** Each herd, and whether two kinds of animal are counted together in it. */
const HERDS: { key: Herd; together: boolean; Icon: typeof IconGoat }[] = [
  { key: "sheep", together: true, Icon: IconGoat },
  { key: "cattle", together: true, Icon: IconCow },
  { key: "camels", together: false, Icon: IconCamel },
];

/** The picture of each animal given. */
const GIVEN_ICON: Record<Given, typeof IconGoat> = {
  sheep: IconGoat,
  tabi: IconCow,
  musinnah: IconCow,
  bintMakhad: IconCamel,
  bintLabun: IconCamel,
  hiqqah: IconCamel,
  jadhaah: IconCamel,
};

/** A grain sack, about 10 wide and 12 tall, from y 1.5 to 13.7. */
const SACK =
  "M7.2 1.5h4.6l-1 2.4c2 1.1 3.3 3.3 3.3 5.8 0 2.5-1.7 4-4.6 4s-4.6-1.5-4.6-4c0-2.5 1.3-4.7 3.3-5.8l-1-2.4Z";

/** Ten sacks of the harvest, with the share that is given filled in. */
function SackRow({ rate, label }: { rate: number; label: string }) {
  const clip = useId();
  const filled = rate * 10;
  return (
    <svg viewBox="0 0 250 34" className="h-auto w-full max-w-sm" role="img" aria-label={label}>
      <defs>
        <clipPath id={clip}>
          <rect x="0" y={13.7 - 12.2 * filled} width="20" height={12.2 * filled} />
        </clipPath>
      </defs>
      {Array.from({ length: 10 }, (_, i) => (
        <g key={i} transform={`translate(${i * 25 - 9} 1) scale(2.2)`}>
          <path d={SACK} strokeWidth="0.6" className={i === 0 ? "fill-brass/15 stroke-brassDeep" : "fill-none stroke-sage/60"} />
          {i === 0 ? <path d={SACK} className="fill-brass" clipPath={`url(#${clip})`} /> : null}
        </g>
      ))}
    </svg>
  );
}

/**
 * Zakat on a farm: the harvest by weight and how it was watered, and each
 * kind of grazing animal by count, each answer drawn as pictures. Kept in
 * this browser for My zakat, never sent.
 */
export default function FarmPlanner({ locale, words: w }: { locale: Locale; words: FarmWords }) {
  const intl = LOCALE_INFO[locale].intl;
  const number = (n: number) => n.toLocaleString(intl, { maximumFractionDigits: 1 });
  const and = (items: string[]) => new Intl.ListFormat(intl, { type: "conjunction" }).format(items);
  const dueText = (dues: Due[]) => and(dues.map((d) => counted(w.given[d.given].count, d.count, intl)));

  // Kept in this browser, so My zakat can show what the farm owes.
  const [farm, saveFarm] = useStoredState(FARM_KEY, parseFarm);
  const { harvest, unit, watering, counts, grazing } = farm;
  // Figures are read with the decimal mark they were typed with (before
  // other languages, always "."); new typing uses this page's, and what was
  // typed before is written again in it.
  const pageMark = decimalMarkFor(intl);
  const mark = farm.decimal ?? ".";
  const amount = (s: string) => parseAmount(s, mark);
  function typed(change: (f: FarmState) => FarmState) {
    const again = (s: string) => withDecimalMark(s, mark, pageMark);
    const before = {
      ...farm,
      harvest: again(harvest),
      counts: { sheep: again(counts.sheep), cattle: again(counts.cattle), camels: again(counts.camels) },
    };
    saveFarm({ ...change(before), decimal: pageMark });
  }
  const setHarvest = (v: string) => typed((f) => ({ ...f, harvest: v }));
  const setCount = (herd: Herd, v: string) => typed((f) => ({ ...f, counts: { ...f.counts, [herd]: v } }));
  const setUnit = (v: "kg" | "maund") => saveFarm({ ...farm, unit: v });
  const setWatering = (v: Watering) => saveFarm({ ...farm, watering: v });
  const setGrazing = (v: boolean) => saveFarm({ ...farm, grazing: v });

  const kg = amount(harvest) * (unit === "maund" ? MAUND_KG : 1);
  const crop = cropZakat(kg, watering);
  const inUnit = (k: number) =>
    unit === "maund"
      ? fmt(w.weightMaund, { maund: number(k / MAUND_KG), kg: number(k) })
      : fmt(w.weightKg, { kg: number(k) });
  const share = w.waterings[watering].share;
  const [fedBefore, fedAfter = ""] = w.fedNote.split("{link}");

  return (
    <div className="space-y-8">
      <section className="card space-y-5 p-5 sm:p-6" aria-labelledby="crops-title">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-pine/30 bg-pine/5 text-pine" aria-hidden>
            <IconSack className="h-6 w-6" />
          </span>
          <div>
            <h2 id="crops-title" className="font-serif text-2xl text-ink">
              {w.crops}
            </h2>
            <p className="mt-1 text-sm text-sage">{w.cropsHint}</p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_10rem]">
          <div>
            <label className="label mb-1.5" htmlFor="farm-harvest">
              {w.howMuch}
            </label>
            <input
              id="farm-harvest"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0"
              className="field nums"
              value={harvest}
              onChange={(e) => setHarvest(e.target.value)}
              aria-describedby="farm-harvest-words"
            />
            <AmountWords id="farm-harvest-words" words={amountInWords(amount(harvest), intl)} />
          </div>
          <div>
            <label className="label mb-1.5" htmlFor="farm-unit">
              {w.weighedIn}
            </label>
            <select id="farm-unit" className="field" value={unit} onChange={(e) => setUnit(e.target.value as "kg" | "maund")}>
              <option value="kg">{w.kg}</option>
              <option value="maund">{w.maund}</option>
            </select>
          </div>
        </div>

        <fieldset>
          <legend className="label mb-2">{w.watered}</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {WATERING.map(({ key, Icon }) => (
              <label
                key={key}
                className={
                  "flex cursor-pointer flex-col items-center gap-1.5 border px-3 py-3 text-center transition " +
                  (watering === key ? "border-pine bg-pine/5" : "border-mist hover:border-sage")
                }
              >
                <input
                  type="radio"
                  name="farm-watering"
                  className="sr-only"
                  checked={watering === key}
                  onChange={() => setWatering(key)}
                />
                <span className={"flex items-center gap-1 " + (watering === key ? "text-pine" : "text-sage")} aria-hidden>
                  <Icon className="h-8 w-8" />
                  {key === "both" ? <IconPump className="h-8 w-8" /> : null}
                </span>
                <span className="text-sm font-medium text-ink">{w.waterings[key].title}</span>
                <span className="text-xs text-sage">{w.waterings[key].detail}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {kg > 0 ? (
          <div className="border-t border-mist pt-4" aria-live="polite">
            {crop.due ? (
              <>
                <p className="font-serif text-2xl text-pine nums">{fmt(w.give, { what: inUnit(crop.kg) })}</p>
                <p className="mt-1 text-sm text-sage">{fmt(w.cropDue, { share, harvest: inUnit(kg) })}</p>
                <div className="mt-3">
                  <SackRow rate={crop.rate} label={w.waterings[watering].sacks} />
                </div>
              </>
            ) : (
              <>
                <p className="font-serif text-2xl text-ink">{w.belowNisab}</p>
                <p className="mt-1 text-sm text-sage nums">
                  {fmt(w.cropBelow, { harvest: inUnit(kg), nisab: number(CROP_NISAB_KG), share })}
                </p>
              </>
            )}
          </div>
        ) : null}
      </section>

      <section className="card space-y-5 p-5 sm:p-6" aria-labelledby="animals-title">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-pine/30 bg-pine/5 text-pine" aria-hidden>
            <IconGoat className="h-6 w-6" />
          </span>
          <div>
            <h2 id="animals-title" className="font-serif text-2xl text-ink">
              {w.animals}
            </h2>
            <p className="mt-1 text-sm text-sage">{w.animalsHint}</p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {HERDS.map(({ key, together, Icon }) => (
            <div key={key} className="border border-mist px-3 pb-3 pt-2">
              <label htmlFor={`farm-${key}`} className="flex items-center gap-2 text-sm font-medium text-ink">
                <Icon className="h-8 w-8 text-sage" />
                <span>
                  {w.herds[key]}
                  {together ? <span className="block text-xs font-normal text-sage">{w.together}</span> : null}
                </span>
              </label>
              <input
                id={`farm-${key}`}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder="0"
                className="field mt-2 nums"
                value={counts[key]}
                onChange={(e) => setCount(key, e.target.value)}
              />
            </div>
          ))}
        </div>

        <fieldset>
          <legend className="label mb-2">{w.grazing}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              { value: true, ...w.grazes },
              { value: false, ...w.fed },
            ].map((o) => (
              <label
                key={String(o.value)}
                className={
                  "flex cursor-pointer gap-3 border px-3 py-2.5 transition " +
                  (grazing === o.value ? "border-pine bg-pine/5" : "border-mist hover:border-sage")
                }
              >
                <input
                  type="radio"
                  name="farm-grazing"
                  checked={grazing === o.value}
                  onChange={() => setGrazing(o.value)}
                  className="mt-1 accent-[rgb(var(--c-pine))]"
                />
                <span>
                  <span className="block text-sm font-medium text-ink">{o.title}</span>
                  <span className="block text-xs text-sage">{o.detail}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {grazing ? (
          <div className="space-y-4">
            {HERDS.map(({ key }) => {
              const n = Math.floor(amount(counts[key]));
              if (!(n > 0)) return null;
              const dues = herdZakat(key, n);
              const step = herdStep(key, n);
              return (
                <div key={key} className="border-t border-mist pt-4" aria-live="polite">
                  <p className="text-sm text-sage nums">{fmt(w.herdCount, { herd: w.herds[key], count: number(n) })}</p>
                  {dues.length ? (
                    <>
                      <p className="font-serif text-2xl text-pine nums">{fmt(w.give, { what: dueText(dues) })}</p>
                      <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
                        {dues.map((d) => {
                          const Icon = GIVEN_ICON[d.given];
                          return (
                            <li key={d.given} className="flex items-center gap-2 text-sm text-ink">
                              <span className="flex" aria-hidden>
                                {Array.from({ length: Math.min(d.count, 6) }, (_, i) => (
                                  <Icon key={i} className="-me-1 h-8 w-8 text-brassDeep" />
                                ))}
                                {d.count > 6 ? <span className="ms-2 self-center text-sm text-sage nums">×{number(d.count)}</span> : null}
                              </span>
                              <span className="text-xs text-sage">{w.given[d.given].what}</span>
                            </li>
                          );
                        })}
                      </ul>
                    </>
                  ) : (
                    <p className="font-serif text-xl text-ink nums">{fmt(w.nothingYet, { count: number(HERD_NISAB[key]) })}</p>
                  )}
                  <details className="mt-3">
                    <summary className="cursor-pointer text-sm font-medium text-pine">{w.table}</summary>
                    <ol className="mt-2 divide-y divide-mist border border-mist text-sm">
                      {HERD_STEPS[key].map((s, i) => (
                        <li
                          key={s.from}
                          className={"flex justify-between gap-3 px-3 py-1.5 " + (i === step ? "bg-brass/10 font-medium text-ink" : "text-sage")}
                          aria-current={i === step ? "true" : undefined}
                        >
                          <span className="nums">
                            {s.to === null
                              ? fmt(w.andMore, { from: number(s.from) })
                              : fmt(w.range, { from: number(s.from), to: number(s.to) })}
                          </span>
                          <span className="text-end">
                            {s.to === null
                              ? w.beyond[key]
                              : key === "camels" && s.from === 5
                                ? w.fewCamels
                                : dueText(s.dues)}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </details>
                </div>
              );
            })}
            <p className="text-xs leading-relaxed text-sage">{w.healthy}</p>
          </div>
        ) : (
          <p className="border-t border-mist pt-4 text-sm leading-relaxed text-sage">
            <Bold text={fedBefore} className="font-medium text-ink" />
            <Link href={localePath(locale, "/calculator")} className="text-pine hover:underline">
              {w.calculator}
            </Link>
            <Bold text={fedAfter} className="font-medium text-ink" />
          </p>
        )}
      </section>
    </div>
  );
}
