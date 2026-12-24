"use client";

import { useMemo, useState } from "react";
import { CATEGORY_LIST, type CategoryMeta } from "@/lib/categories";
import { categoryForMadhhab, type Madhhab } from "@/lib/madhhab";
import { KARAT_PURITY, isWeighable, metalFor, pricePerGram, valueByWeight, type Metal } from "@/lib/metals";
import { toCents } from "@/lib/money";
import { inAccountLanguage, sendJson } from "@/lib/client-fetch";
import type { Asset } from "@/db/schema";
import { fmt } from "@/i18n/config";
import { categoryWords } from "@/i18n/app/formats";
import { useAppText } from "@/components/AppText";
import AmountField from "@/components/AmountField";
import BottomBar from "@/components/BottomBar";
import { haveKind, type HaveKind } from "@/lib/have-kinds";
import { plainMoney } from "@/components/plain-money";

/** The groups of the full list, in order; their names are in the account's language. */
const GROUPS: CategoryMeta["group"][] = ["liquid", "metals", "investments", "business", "other"];

/** The one karat label with a word in it. */
const STERLING = "Sterling (925)";

export type AssetPrices = { goldPricePerGram: number; silverPricePerGram: number };

/** A choice that opens more fields under it: a box to tick, and what it asks, set in from the edge. */
function Option({
  checked,
  onChange,
  label,
  children,
}: {
  checked: boolean;
  onChange: (on: boolean) => void;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-base text-ink">
        <input type="checkbox" className="h-5 w-5 shrink-0 accent-pine" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        {label}
      </label>
      {checked ? <div className="mb-2 ms-2.5 mt-2 space-y-4 border-s-2 border-mist ps-5">{children}</div> : null}
    </div>
  );
}

/**
 * One form for adding and changing a holding, so both follow the same rules:
 * the part that counts resets to the kind's own when the kind changes, and
 * metals can be entered by weight to follow the price in Settings. Adding,
 * the kind was chosen on the tiles a step before; changing, it is a list.
 */
export default function AssetForm({
  asset,
  kind,
  currency,
  madhhab,
  prices,
  initialCategory,
  initialLabel,
  onSaved,
}: {
  /** The holding being changed; omit to add a new one. */
  asset?: Asset;
  /** Adding: the tile chosen. "Something else" asks which kind in a list. */
  kind?: HaveKind;
  currency: string;
  madhhab: Madhhab;
  prices: AssetPrices;
  initialCategory?: string;
  initialLabel?: string;
  onSaved: (row: Asset) => void;
}) {
  const { intl, t } = useAppText();
  const a = t.assets;
  const money = (amount: number) => plainMoney(amount, currency, intl);
  const editing = Boolean(asset);
  const idPrefix = asset ? `asset-${asset.id}` : "asset-new";
  const offered = kind ? (haveKind(kind).categories as readonly string[]) : [];
  const startCategory =
    asset?.category ??
    (initialCategory && CATEGORY_LIST.some((c) => c.key === initialCategory) ? initialCategory : undefined) ??
    offered[0] ??
    CATEGORY_LIST[0].key;
  // Changing, or "Something else": the kind is chosen from a list, the
  // whole one when changing, the rarer kinds the tile names when adding.
  const listKinds = editing || kind === "more" || !kind;
  const choices = editing || !kind ? CATEGORY_LIST : CATEGORY_LIST.filter((c) => offered.includes(c.key));

  const [category, setCategory] = useState<string>(startCategory);
  const [label, setLabel] = useState(asset?.label ?? initialLabel ?? "");
  const [amount, setAmount] = useState(asset ? String(asset.amount) : "");
  const [portion, setPortion] = useState(
    String(asset?.zakatablePortion ?? categoryForMadhhab(startCategory, madhhab).defaultZakatablePortion),
  );
  const [hawlStartDate, setHawlStartDate] = useState(asset?.hawlStartDate ?? "");
  const [note, setNote] = useState(asset?.note ?? "");
  const [byWeight, setByWeight] = useState(Boolean(asset?.grams));
  const [inForeign, setInForeign] = useState(Boolean(asset?.foreignCurrency));
  const [foreignCurrency, setForeignCurrency] = useState(asset?.foreignCurrency ?? "USD");
  const [foreignAmount, setForeignAmount] = useState(asset?.foreignAmount != null ? String(asset.foreignAmount) : "");
  const [fxRate, setFxRate] = useState(asset?.fxRate != null ? String(asset.fxRate) : "");
  const [rateHint, setRateHint] = useState<string | null>(null);
  const [grams, setGrams] = useState(asset?.grams ? String(asset.grams) : "");
  const [purity, setPurity] = useState(String(asset?.purity ?? 1));
  const [metal, setMetal] = useState<Metal>(asset?.metal === "silver" ? "silver" : "gold");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const meta = useMemo(() => categoryForMadhhab(category, madhhab), [category, madhhab]);
  const words = categoryWords(t, category, madhhab);
  const weighable = isWeighable(category);
  const weighed = weighable && byWeight;
  const foreign = !weighed && inForeign;
  const foreignValue = foreign ? toCents((parseFloat(foreignAmount) || 0) * (parseFloat(fxRate) || 0)) : 0;
  const activeMetal = metalFor(category, metal);
  const perGram = activeMetal ? pricePerGram(activeMetal, prices) : 0;
  const weightValue = weighed ? valueByWeight(parseFloat(grams), parseFloat(purity), perGram) : 0;

  async function suggestRate() {
    setRateHint(null);
    const res = await fetch(`/api/fx?from=${encodeURIComponent(foreignCurrency)}&to=${encodeURIComponent(currency)}`).catch(() => null);
    const data = (await res?.json().catch(() => ({}))) ?? {};
    if (!res?.ok) {
      setRateHint(data.error ? inAccountLanguage(data.error) : a.rateByHand);
      return;
    }
    setFxRate(String(data.rate));
    setRateHint(fmt(a.rateFrom, { source: `${data.source ?? a.freeSource}${data.asOf ? `, ${data.asOf}` : ""}` }));
  }

  function pickCategory(next: string) {
    setCategory(next);
    // A new kind brings its own part that counts; keeping the old one is
    // how cash ended up counted at 25% or long-term shares at 100%.
    setPortion(String(categoryForMadhhab(next, madhhab).defaultZakatablePortion));
    if (!isWeighable(next)) setByWeight(false);
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (foreign && !(parseFloat(fxRate) > 0)) {
      setError(fmt(a.rateNeeded, { currency, foreign: foreignCurrency }));
      return;
    }
    if (weighed && !(weightValue > 0)) {
      setError(perGram > 0 ? a.weightNeeded : a.priceNeeded[activeMetal ?? "gold"]);
      return;
    }
    setBusy(true);
    const body = {
      category,
      label,
      amount: weighed ? weightValue : foreign ? foreignValue : amount,
      // Kinds with a fixed part always count in full.
      zakatablePortion: meta.portionEditable ? portion : meta.defaultZakatablePortion,
      hawlStartDate: hawlStartDate || null,
      note: note || null,
      grams: weighed ? grams : null,
      purity: weighed ? purity : null,
      metal: weighed && category === "jewellery" ? metal : null,
      foreignCurrency: foreign ? foreignCurrency : null,
      foreignAmount: foreign ? foreignAmount : null,
      fxRate: foreign ? fxRate : null,
    };
    const res = asset
      ? await sendJson<Asset>(`/api/assets/${asset.id}`, "PATCH", body, a.couldNotSaveThis)
      : await sendJson<Asset>("/api/assets", "POST", body, a.couldNotAddThis);
    if (!res.ok) {
      setBusy(false);
      setError(res.error);
      return;
    }
    // Busy until the page it goes back to has opened.
    onSaved(res.data);
  }

  // Adding "something else", the kind comes first; changing a holding, its
  // name and figure do, and the kind (rarely changed) follows them.
  const kindList = (
    <div>
      <label className="label mb-1.5" htmlFor={`${idPrefix}-category`}>
        {a.whatKind}
      </label>
      <select id={`${idPrefix}-category`} className="field" value={category} onChange={(e) => pickCategory(e.target.value)}>
        {GROUPS.map((g) => (
          <optgroup key={g} label={a.groups[g]}>
            {choices.filter((c) => c.group === g).map((c) => (
              <option key={c.key} value={c.key}>
                {categoryWords(t, c.key).label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  );

  return (
    <form onSubmit={submit} className="max-w-xl">
      {/* How this kind counts, before anything is typed. */}
      <p className="text-base text-sage">{words.note}</p>

      <div className="mt-6 space-y-5">
        {listKinds && !editing ? kindList : null}

        <div>
          <label className="label mb-1.5" htmlFor={`${idPrefix}-label`}>
            {a.nameIt}
          </label>
          <input
            id={`${idPrefix}-label`}
            className="field"
            dir="auto"
            placeholder={a.namePlaceholder}
            value={label}
            maxLength={120}
            onChange={(e) => setLabel(e.target.value)}
            required
          />
        </div>

        {!weighed && !foreign ? (
          <AmountField id={`${idPrefix}-amount`} label={fmt(a.amountIn, { currency })} value={amount} onChange={setAmount} />
        ) : null}

        {editing ? kindList : null}

        {meta.portionEditable ? (
          <div>
            <label className="label mb-1.5" htmlFor={`${idPrefix}-portion`}>
              {a.portion}
            </label>
            <input
              id={`${idPrefix}-portion`}
              type="number"
              inputMode="decimal"
              step="0.05"
              min="0"
              max="1"
              className="field nums sm:max-w-[12rem]"
              value={portion}
              onChange={(e) => setPortion(e.target.value)}
              required
            />
            {category === "receivables" || category === "business_inventory" ? (
              <p className="mt-1.5 text-sm text-sage">{category === "receivables" ? a.receivablesHint : a.businessHint}</p>
            ) : null}
          </div>
        ) : category === "business_inventory" ? (
          <p className="text-sm text-sage">{a.businessHint}</p>
        ) : null}

        <div className="space-y-1 border-t border-mist pt-3">
          {weighable ? (
            <Option checked={byWeight} onChange={setByWeight} label={a.byWeight[activeMetal ?? "gold"]}>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label mb-1.5" htmlFor={`${idPrefix}-grams`}>
                    {a.grams}
                  </label>
                  <input
                    id={`${idPrefix}-grams`}
                    type="number"
                    inputMode="decimal"
                    step="any"
                    min="0"
                    className="field nums"
                    value={grams}
                    onChange={(e) => setGrams(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="label mb-1.5" htmlFor={`${idPrefix}-purity`}>
                    {a.purity}
                  </label>
                  <input
                    id={`${idPrefix}-purity`}
                    type="number"
                    inputMode="decimal"
                    step="any"
                    min="0"
                    max="1"
                    list={`${idPrefix}-karats`}
                    className="field nums"
                    value={purity}
                    onChange={(e) => setPurity(e.target.value)}
                    required
                  />
                  <datalist id={`${idPrefix}-karats`}>
                    {KARAT_PURITY.map((k) => (
                      <option key={k.label} value={k.purity}>
                        {k.label === STERLING ? a.sterling : k.label}
                      </option>
                    ))}
                  </datalist>
                </div>
              </div>
              {category === "jewellery" ? (
                <div className="sm:max-w-[16rem]">
                  <label className="label mb-1.5" htmlFor={`${idPrefix}-metal`}>
                    {a.metal}
                  </label>
                  <select
                    id={`${idPrefix}-metal`}
                    className="field"
                    value={metal}
                    onChange={(e) => setMetal(e.target.value === "silver" ? "silver" : "gold")}
                  >
                    <option value="gold">{a.metals.gold}</option>
                    <option value="silver">{a.metals.silver}</option>
                  </select>
                </div>
              ) : null}
              <p className="text-sm text-sage nums">
                {perGram > 0
                  ? fmt(a.perGram, { price: money(perGram), value: money(weightValue) })
                  : a.setPriceFirst[activeMetal ?? "gold"]}
              </p>
            </Option>
          ) : null}

          {!weighed ? (
            <Option checked={inForeign} onChange={setInForeign} label={a.foreign}>
              <div className="grid gap-4 sm:grid-cols-[8rem_1fr]">
                <div>
                  <label className="label mb-1.5" htmlFor={`${idPrefix}-fcur`}>
                    {a.currency}
                  </label>
                  <input
                    id={`${idPrefix}-fcur`}
                    className="field uppercase"
                    maxLength={3}
                    autoCapitalize="characters"
                    autoComplete="off"
                    value={foreignCurrency}
                    onChange={(e) => setForeignCurrency(e.target.value.toUpperCase())}
                    required
                  />
                </div>
                <div>
                  <label className="label mb-1.5" htmlFor={`${idPrefix}-famount`}>
                    {fmt(a.amountIn, { currency: foreignCurrency || "…" })}
                  </label>
                  <input
                    id={`${idPrefix}-famount`}
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0"
                    className="field nums"
                    value={foreignAmount}
                    onChange={(e) => setForeignAmount(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div>
                <label className="label mb-1.5" htmlFor={`${idPrefix}-rate`}>
                  <span dir="ltr">
                    1 {foreignCurrency || "…"} = ? {currency}
                  </span>
                </label>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <input
                    id={`${idPrefix}-rate`}
                    type="number"
                    inputMode="decimal"
                    step="any"
                    min="0"
                    className="field nums max-w-[12rem]"
                    value={fxRate}
                    onChange={(e) => setFxRate(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="inline-flex min-h-[44px] items-center text-label font-semibold text-pine hover:text-ink disabled:opacity-50"
                    onClick={() => void suggestRate()}
                    disabled={foreignCurrency.length !== 3}
                  >
                    {a.lookUpRate}
                  </button>
                </div>
                <p className="mt-1.5 text-sm text-sage">
                  {foreignValue > 0 ? `${fmt(a.countsAs, { amount: money(foreignValue) })} ` : ""}
                  {rateHint ?? a.rateHint}
                </p>
              </div>
            </Option>
          ) : null}

          <details open={Boolean(asset?.hawlStartDate || asset?.note) || undefined} className="group">
            <summary className="flex list-none items-center justify-between gap-4 text-base text-pine hover:text-ink [&::-webkit-details-marker]:hidden">
              {a.noteOrDate}
              <span aria-hidden className="text-xl leading-none transition-transform group-open:rotate-45">+</span>
            </summary>
            <div className="mb-2 ms-2.5 mt-2 space-y-4 border-s-2 border-mist ps-5">
              <div>
                <label className="label mb-1.5" htmlFor={`${idPrefix}-note`}>
                  {a.note}
                </label>
                <input
                  id={`${idPrefix}-note`}
                  className="field"
                  dir="auto"
                  placeholder={a.notePlaceholder}
                  value={note}
                  maxLength={400}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>
              <div>
                <label className="label mb-1.5" htmlFor={`${idPrefix}-hawl`}>
                  {a.reminderDate}
                </label>
                <input
                  id={`${idPrefix}-hawl`}
                  type="date"
                  className="field sm:max-w-[16rem]"
                  value={hawlStartDate}
                  onChange={(e) => setHawlStartDate(e.target.value)}
                  aria-describedby={`${idPrefix}-hawl-help`}
                />
                <p id={`${idPrefix}-hawl-help`} className="mt-1.5 text-sm text-sage">
                  {a.reminderHelp}
                </p>
              </div>
            </div>
          </details>
        </div>

        {error ? (
          <p className="text-base text-danger" role="alert">
            {error}
          </p>
        ) : null}
      </div>

      <BottomBar>
        <button type="submit" disabled={busy} className="btn-primary w-full md:w-auto">
          {busy ? t.common.saving : editing ? t.common.save : a.addIt}
        </button>
      </BottomBar>
    </form>
  );
}
