"use client";

import Link from "next/link";
import { IconChild, IconClose, IconUsers } from "@/components/icons";
import { Money } from "@/components/home/Money";
import NisabLine from "@/components/public/NisabLine";
import { CurrencySelect, useVisitorCurrency } from "@/components/public/VisitorCurrency";
import { Choice, MoneyInput, purityOptionsFor } from "@/components/ZakatCalculator";
import { LOCALE_INFO, fmt, localePath, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages/en";
import { decimalMarkFor, parseAmount, withDecimalMark, type DecimalMark } from "@/lib/calculator";
import { FAMILY_KEY } from "@/lib/phone-features";
import { setStoredValue, useStoredValue } from "@/lib/client-store";
import { useMetalPrices } from "@/components/public/useMetalPrices";
import { familyOf, personFromNet, personZakat } from "@/lib/family";
import { useMyDraft } from "@/components/public/useMyDraft";
import { TOLA_GRAMS, usesTola } from "@/lib/metals";
import { formatMoney } from "@/lib/money";
import { TOLA_NISAB_TOLAS, gramsText, nisabGrams, usesTolaNisab } from "@/lib/nisab";

/** The planner's words in one language, with the calculator's name for a karat. */
export type FamilyWords = Messages["familyPage"]["planner"] & {
  /** "{k}k ({fineness})". */
  karatOption: string;
  /** The balance line's "Above the nisab", from the calculator. */
  above: string;
};

const MAX_PEOPLE = 12;

type Relation = keyof FamilyWords["relations"];

const RELATIONS: { key: Relation; child?: boolean }[] = [
  { key: "me" },
  { key: "spouse" },
  { key: "son", child: true },
  { key: "daughter", child: true },
  { key: "mother" },
  { key: "father" },
  { key: "other" },
];
const GOLD_PURITIES = purityOptionsFor("gold").map((k) => String(k.purity));

interface Member {
  id: string;
  who: Relation;
  name: string;
  cash: string;
  gold: string;
  purity: string;
  debts: string;
}

interface Family {
  members: Member[];
  standard: "silver" | "gold";
  unit: "g" | "tola" | null;
  /** The decimal mark the figures were typed with, from the page's language. */
  decimal: DecimalMark | null;
}

const text = (x: unknown, max = 40) => (typeof x === "string" ? x.slice(0, max) : "");

function newMember(who: Relation, n: number): Member {
  return { id: `${who}-${n}`, who, name: "", cash: "", gold: "", purity: "0.916", debts: "" };
}

const START: Family = { members: [newMember("me", 0)], standard: "silver", unit: null, decimal: null };

/** What this browser kept, or a family of one if nothing (or nonsense) was. */
function parseFamily(raw: string | null): Family {
  if (!raw) return START;
  try {
    const v = JSON.parse(raw) as Partial<Family>;
    const members = Array.isArray(v.members)
      ? v.members.slice(0, MAX_PEOPLE).map((m, i) => ({
          id: text(m?.id) || `p-${i}`,
          who: RELATIONS.some((r) => r.key === m?.who) ? (m.who as Relation) : "other",
          name: text(m?.name),
          cash: text(m?.cash),
          gold: text(m?.gold),
          purity: GOLD_PURITIES.includes(m?.purity) ? (m.purity as string) : "0.916",
          debts: text(m?.debts),
        }))
      : [];
    return {
      members: members.length ? members : START.members,
      standard: v.standard === "gold" ? "gold" : "silver",
      unit: v.unit === "g" || v.unit === "tola" ? v.unit : null,
      decimal: v.decimal === "," || v.decimal === "." ? v.decimal : null,
    };
  } catch {
    return START;
  }
}

/**
 * Zakat for a household, one person at a time: each person's cash, gold, and
 * debts against the nisab on their own, with a balance line each, and a warning
 * when adding everyone together would give the wrong answer. Kept in this
 * browser only.
 */
export default function FamilyPlanner({ locale, words: w }: { locale: Locale; words: FamilyWords }) {
  const intl = LOCALE_INFO[locale].intl;
  const [currency, setCurrency] = useVisitorCurrency();
  const family = parseFamily(useStoredValue(FAMILY_KEY));
  const save = (next: Family) => setStoredValue(FAMILY_KEY, JSON.stringify(next));
  const prices = useMetalPrices(currency);
  const known = prices.gold !== null;
  const nisab = prices.nisab[family.standard];
  const unit = family.unit ?? (usesTola(currency) ? "tola" : "g");
  const money = (n: number) => formatMoney(n, currency, intl);
  // Figures are read with the decimal mark they were typed with (before
  // other languages, always "."); new typing uses this page's, and what was
  // typed before is written again in it.
  const pageMark = decimalMarkFor(intl);
  const mark = family.decimal ?? ".";
  const amount = (s: string) => parseAmount(s, mark);
  const karats = purityOptionsFor("gold", { karat: w.karatOption });
  // Nisab's weight: in grams, or in tola too where it is reckoned by the tola.
  const weight = (metal: "silver" | "gold") => {
    const grams = gramsText(nisabGrams(currency)[metal], intl);
    return usesTolaNisab(currency)
      ? fmt(w.weightTola, { tola: gramsText(TOLA_NISAB_TOLAS[metal], intl), grams })
      : fmt(w.weightGrams, { grams });
  };
  // A sentence starts with a capital, whatever name opens it.
  const upperFirst = (s: string) => s.charAt(0).toLocaleUpperCase(intl) + s.slice(1);
  const sentence = (template: string, values: Record<string, string>) => upperFirst(fmt(template, values));
  const and = (items: string[]) => new Intl.ListFormat(intl, { type: "conjunction" }).format(items);

  // The visitor's own figures, if they worked them out in the calculator or
  // guide: their card uses those rather than asking again.
  const mine = useMyDraft(currency);
  const fromMine = mine.started && !mine.outcome.needsPrices && mine.draft.currency === currency;
  const result = familyOf(
    family.members.map((m) =>
      m.who === "me" && fromMine
        ? personFromNet(mine.outcome.result.grossZakatable, mine.outcome.result.netZakatable, nisab)
        : personZakat(
            {
              cash: amount(m.cash),
              goldGrams: amount(m.gold) * (unit === "tola" ? TOLA_GRAMS : 1),
              goldPurity: Number(m.purity),
              debts: amount(m.debts),
            },
            prices.gold ?? 0,
            nisab,
          ),
    ),
    nisab,
  );
  const nameOf = (m: Member) => m.name.trim() || w.relations[m.who];
  const say = (m: Member) => m.name.trim() || w.say[m.who];
  const isYou = (m: Member) => !m.name.trim() && m.who === "me";

  function change(id: string, patch: Partial<Member>) {
    const typed = !("name" in patch);
    // Figures typed now are read with this page's decimal mark, so those
    // typed on a page in another language are written again in it first.
    const again = (m: Member): Member =>
      typed && mark !== pageMark
        ? {
            ...m,
            cash: withDecimalMark(m.cash, mark, pageMark),
            gold: withDecimalMark(m.gold, mark, pageMark),
            debts: withDecimalMark(m.debts, mark, pageMark),
          }
        : m;
    save({
      ...family,
      decimal: typed ? pageMark : family.decimal,
      members: family.members.map((m) => (m.id === id ? { ...again(m), ...patch } : again(m))),
    });
  }
  function add(who: Relation) {
    if (family.members.length >= MAX_PEOPLE) return;
    const n = Math.max(0, ...family.members.map((m) => Number(m.id.split("-").pop()) || 0)) + 1;
    save({ ...family, members: [...family.members, newMember(who, n)] });
  }
  function remove(id: string) {
    save({ ...family, members: family.members.filter((m) => m.id !== id) });
  }

  const hasChild = family.members.some((m) => RELATIONS.find((r) => r.key === m.who)?.child);
  const owing = family.members.filter((_, i) => result.people[i].due);
  const underAlone = family.members.filter((_, i) => result.people[i].net > 0 && !result.people[i].due);
  const [givesBefore, givesAfter = ""] = w.gives.split("{amount}");
  const pooled = underAlone.length === 1 && !isYou(underAlone[0]) ? w.pooledOne : w.pooledMany;
  const [pooledBefore, pooledAfter = ""] = pooled
    .split("{amount}")
    .map((part) => fmt(part, { names: and(underAlone.map(say)) }));

  return (
    <div className="space-y-6">
      <section className="card px-gutter py-5 sm:p-6" aria-labelledby="family-prices">
        <h2 id="family-prices" className="sr-only">
          {w.pricesTitle}
        </h2>
        <div className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <CurrencySelect value={currency} onChange={setCurrency} label={w.currency} locale={locale} />
          <fieldset>
            <legend className="label mb-1.5">{w.weighIn}</legend>
            <div className="segmented">
              {(["g", "tola"] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  aria-pressed={unit === u}
                  onClick={() => save({ ...family, unit: u })}
                  className="segment"
                >
                  {u === "g" ? w.grams : w.tola}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
        <fieldset>
          <legend className="label mb-2">{w.nisab}</legend>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {(["silver", "gold"] as const).map((s) => (
              <Choice
                key={s}
                name="family-nisab"
                checked={family.standard === s}
                onChange={() => save({ ...family, standard: s })}
                title={fmt(s === "silver" ? w.silver : w.gold, { weight: weight(s) })}
                detail={
                  (known ? money(prices.nisab[s]) : prices.failed ? w.priceFailed : w.priceLoading) +
                  (s === "silver" ? ` · ${w.cautious}` : "")
                }
              />
            ))}
          </div>
        </fieldset>
        </div>
      </section>

      <p className="text-base leading-relaxed text-sage">{w.intro}</p>

      <ul className="grid gap-4 sm:grid-cols-2">
        {family.members.map((m, i) => {
          const r = result.people[i];
          const child = RELATIONS.find((x) => x.key === m.who)?.child;
          const Icon = child ? IconChild : IconUsers;
          return (
            <li key={m.id} className="card flex flex-col gap-4 px-gutter py-5" aria-label={nameOf(m)}>
              <div className="flex items-start gap-3">
                <Icon className="mt-1 h-7 w-7 shrink-0 text-sage" />
                <div className="min-w-0 flex-1">
                  <label htmlFor={`${m.id}-name`} className="block text-sm text-sage">
                    {w.relations[m.who]}
                  </label>
                  <input
                    id={`${m.id}-name`}
                    type="text"
                    autoComplete="off"
                    placeholder={m.who === "me" ? w.yourName : w.name}
                    className="min-h-[40px] w-full border-0 border-b border-mist bg-transparent px-0 py-1 font-serif text-xl text-ink placeholder:text-sage/70 focus:border-pine focus:outline-none focus:ring-0"
                    value={m.name}
                    onChange={(e) => change(m.id, { name: e.target.value.slice(0, 40) })}
                  />
                </div>
                {family.members.length > 1 ? (
                  <button
                    type="button"
                    className="-me-2 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-control text-sage transition-colors hover:text-ink"
                    onClick={() => remove(m.id)}
                    aria-label={fmt(w.remove, { name: nameOf(m) })}
                  >
                    <IconClose className="h-5 w-5" />
                  </button>
                ) : null}
              </div>
              {m.who === "me" && fromMine ? (
                <div className="border-s-2 border-brass ps-3 text-base">
                  <p className="font-semibold text-ink">{w.fromMine}</p>
                  <p className="mt-0.5 text-sm text-sage nums">
                    {fmt(w.allYouOwn, { amount: money(mine.outcome.result.grossZakatable) })}
                    {mine.outcome.result.deductibleLiabilities > 0
                      ? fmt(w.lessDebts, { amount: money(mine.outcome.result.netZakatable) })
                      : ""}
                  </p>
                  <Link
                    href={localePath(locale, "/calculator")}
                    className="inline-flex min-h-[44px] items-center text-label font-semibold text-pine underline decoration-pine/40 underline-offset-4 hover:decoration-pine"
                  >
                    {w.change}
                  </Link>
                </div>
              ) : (
              <>
              <MoneyInput
                id={`${m.id}-cash`}
                label={w.cash}
                currency={currency}
                value={m.cash}
                onChange={(v) => change(m.id, { cash: v })}
                intl={intl}
                decimal={mark}
              />
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2.5">
                <div>
                  <label className="label mb-1.5" htmlFor={`${m.id}-gold`}>
                    {unit === "g" ? w.goldGrams : w.goldTola}
                  </label>
                  <input
                    id={`${m.id}-gold`}
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder="0"
                    className="field nums"
                    value={m.gold}
                    onChange={(e) => change(m.id, { gold: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label mb-1.5" htmlFor={`${m.id}-purity`}>
                    {w.karat}
                  </label>
                  <select
                    id={`${m.id}-purity`}
                    className="field px-3"
                    value={m.purity}
                    onChange={(e) => change(m.id, { purity: e.target.value })}
                  >
                    {karats.map((k) => (
                      <option key={k.purity} value={String(k.purity)}>
                        {k.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <MoneyInput
                id={`${m.id}-debts`}
                label={w.debts}
                currency={currency}
                value={m.debts}
                onChange={(v) => change(m.id, { debts: v })}
                intl={intl}
                decimal={mark}
              />
              </>
              )}
              {known && r.owns > 0 ? (
                // What this person has against the nisab, as the answer draws
                // it, then what they owe: their figure, and whose money it is.
                <div className="border-t border-mist pt-4" aria-live="polite">
                  <NisabLine
                    net={r.net}
                    nisab={nisab}
                    currency={currency}
                    intl={intl}
                    labels={{ above: w.above, below: w.under, counts: w.has, nisab: w.nisab }}
                  />
                  {r.due ? (
                    <p className="mt-4">
                      <Money amount={r.zakat} currency={currency} locale={intl} className="block font-serif text-[2rem] font-medium leading-none text-ink" />
                      <span className="mt-1.5 block text-sm text-sage">{isYou(m) ? w.youOwe : sentence(w.theyOwe, { name: say(m) })}</span>
                    </p>
                  ) : (
                    <p className="mt-3 text-sm text-sage">{isYou(m) ? w.nothingYou : w.nothingThem}</p>
                  )}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>

      {family.members.length < MAX_PEOPLE ? (
        <div>
          <p className="label mb-2">{w.add}</p>
          <div className="flex flex-wrap gap-2">
            {RELATIONS.filter((r) => r.key !== "me").map((r) => (
              <button
                key={r.key}
                type="button"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-control border border-mist bg-surface px-3.5 text-label font-medium text-ink transition-colors hover:border-pine"
                onClick={() => add(r.key)}
              >
                <span aria-hidden className="text-lg leading-none text-pine">
                  +
                </span>
                {w.relations[r.key]}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {known && result.pooled > 0 ? (
        <section className="border-t-2 border-ink pt-5" aria-labelledby="family-total" aria-live="polite">
          <h2 id="family-total" className="font-serif text-h2 text-ink">
            {result.total > 0 ? (
              <>
                {givesBefore}
                <span className="nums">{money(result.total)}</span>
                {givesAfter}
              </>
            ) : (
              w.noOne
            )}
          </h2>
          {/* Who gives what, when it is more than one person: for one, the heading says it. */}
          {owing.length > 1 ? (
            <ul className="mt-3 divide-y divide-mist border-y border-mist">
              {owing.map((m) => {
                const i = family.members.indexOf(m);
                return (
                  <li key={m.id} className="flex min-h-[52px] items-center justify-between gap-3 py-2.5">
                    <span className="text-base text-ink">{upperFirst(say(m))}</span>
                    <Money amount={result.people[i].zakat} currency={currency} locale={intl} className="font-serif text-xl text-ink" />
                  </li>
                );
              })}
            </ul>
          ) : null}
          {result.poolingMisleads ? (
            <p className="mt-4 border-s-2 border-brass ps-4 text-base leading-relaxed text-ink">
              {pooledBefore}
              <span className="nums">{money(result.pooled)}</span>
              {pooledAfter}
            </p>
          ) : null}
          <p className="mt-4 text-sm leading-relaxed text-sage">{w.eachPays}</p>
          {hasChild ? <p className="mt-2 text-sm leading-relaxed text-sage">{w.child}</p> : null}
        </section>
      ) : null}
    </div>
  );
}
