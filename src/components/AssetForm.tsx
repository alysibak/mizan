"use client";

import { useMemo, useState } from "react";
import { SpeakButton, SpeakStatus, useSpokenAmount } from "@/components/SpeakAmount";
import { CATEGORY_LIST, type CategoryMeta } from "@/lib/categories";
import { categoryForMadhhab, type Madhhab } from "@/lib/madhhab";
import {
  KARAT_PURITY,
  isWeighable,
  metalFor,
  pricePerGram,
  valueByWeight,
  type Metal,
} from "@/lib/metals";
import { formatMoney, toCents } from "@/lib/money";
import { inAccountLanguage, sendJson } from "@/lib/client-fetch";
import type { Asset } from "@/db/schema";
import { fmt, localePath } from "@/i18n/config";
import { categoryWords } from "@/i18n/app/formats";
import { useAppText } from "@/components/AppText";
import { HaveElsewhere, HaveTiles } from "@/components/HaveTiles";
import { haveKind, isGuideAlso, kindForCategory, type HaveKind, type HaveText } from "@/lib/have-kinds";

/** The groups of the full list, in order; their names are in the account's language. */
const GROUPS: CategoryMeta["group"][] = ["liquid", "metals", "investments", "business", "other"];

/** The one karat label with a word in it. */
const STERLING = "Sterling (925)";

export type AssetPrices = { goldPricePerGram: number; silverPricePerGram: number };

/**
 * One form for adding and editing a holding, so both follow the same rules:
 * the zakatable portion resets to the category default when the category
 * changes, and metals can be entered by weight to follow the price in settings.
 */
export default function AssetForm({
  asset,
  currency,
  madhhab,
  prices,
  initialCategory,
  initialLabel,
  have,
  onSaved,
  onCancel,
}: {
  /** The holding being edited; omit to add a new one. */
  asset?: Asset;
  currency: string;
  madhhab: Madhhab;
  prices: AssetPrices;
  initialCategory?: string;
  initialLabel?: string;
  /**
   * "What do you have?" in the guide's words, for adding: the same tiles as
   * the guide and setup. Editing changes the kind in the full list instead.
   */
  have?: HaveText;
  onSaved: () => void;
  onCancel?: () => void;
}) {
  const { intl, t, locale } = useAppText();
  const money = (amount: number) => formatMoney(amount, currency, intl);
  const editing = Boolean(asset);
  const idPrefix = asset ? `asset-${asset.id}` : "asset-new";
  const startCategory =
    asset?.category ??
    CATEGORY_LIST.find((c) => c.key === initialCategory)?.key ??
    CATEGORY_LIST[0].key;

  const [category, setCategory] = useState<string>(startCategory);
  // The tile it is under. "Something else" opens the full list; a kind the
  // account keeps no line for (crops, family…) points to its own page.
  const [kind, setKind] = useState<HaveKind>(() => kindForCategory(startCategory));
  const allKinds = kind === "more";
  const holdable = haveKind(kind).categories.length > 0;
  const [label, setLabel] = useState(asset?.label ?? initialLabel ?? "");
  const [amount, setAmount] = useState(asset ? String(asset.amount) : "");
  // Say the amount instead of typing it, where the browser can listen. Amounts are typed with a dot here.
  const voice = useSpokenAmount(".", setAmount);
  const [portion, setPortion] = useState(
    String(asset?.zakatablePortion ?? categoryForMadhhab(startCategory, madhhab).defaultZakatablePortion),
  );
  const [hawlStartDate, setHawlStartDate] = useState(asset?.hawlStartDate ?? "");
  const [note, setNote] = useState(asset?.note ?? "");
  const [byWeight, setByWeight] = useState(Boolean(asset?.grams));
  const [inForeign, setInForeign] = useState(Boolean(asset?.foreignCurrency));
  const [foreignCurrency, setForeignCurrency] = useState(asset?.foreignCurrency ?? "USD");
  const [foreignAmount, setForeignAmount] = useState(
    asset?.foreignAmount != null ? String(asset.foreignAmount) : "",
  );
  const [fxRate, setFxRate] = useState(asset?.fxRate != null ? String(asset.fxRate) : "");
  const [rateHint, setRateHint] = useState<string | null>(null);
  const [grams, setGrams] = useState(asset?.grams ? String(asset.grams) : "");
  const [purity, setPurity] = useState(String(asset?.purity ?? 1));
  const [metal, setMetal] = useState<Metal>(
    asset?.metal === "silver" ? "silver" : "gold",
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const meta = useMemo(() => categoryForMadhhab(category, madhhab), [category, madhhab]);
  const weighable = isWeighable(category);
  const weighed = weighable && byWeight;
  const foreign = !weighed && inForeign;
  const foreignValue = foreign
    ? toCents((parseFloat(foreignAmount) || 0) * (parseFloat(fxRate) || 0))
    : 0;

  async function suggestRate() {
    setRateHint(null);
    const res = await fetch(
      `/api/fx?from=${encodeURIComponent(foreignCurrency)}&to=${encodeURIComponent(currency)}`,
    ).catch(() => null);
    const data = (await res?.json().catch(() => ({}))) ?? {};
    if (!res?.ok) {
      setRateHint(data.error ? inAccountLanguage(data.error) : t.assets.rateByHand);
      return;
    }
    setFxRate(String(data.rate));
    setRateHint(
      fmt(t.assets.rateFrom, {
        source: `${data.source ?? t.assets.freeSource}${data.asOf ? `, ${data.asOf}` : ""}`,
      }),
    );
  }
  const activeMetal = metalFor(category, metal);
  const perGram = activeMetal ? pricePerGram(activeMetal, prices) : 0;
  const weightValue = weighed
    ? valueByWeight(parseFloat(grams), parseFloat(purity), perGram)
    : 0;

  function pickCategory(next: string) {
    setCategory(next);
    // A new category brings its own default portion; keeping the old one is
    // how cash ended up counted at 25% or long-term stocks at 100%.
    setPortion(String(categoryForMadhhab(next, madhhab).defaultZakatablePortion));
    if (!isWeighable(next)) setByWeight(false);
  }

  /** A tile: its usual category, or the rarer kinds' first under "Something else". */
  function pickKind(next: HaveKind) {
    setKind(next);
    const { categories } = haveKind(next);
    if (next === "more" && categories.some((c) => c === category)) return;
    if (categories.length) pickCategory(categories[0]);
  }

  function reset() {
    pickCategory(CATEGORY_LIST[0].key);
    setKind(kindForCategory(CATEGORY_LIST[0].key));
    setLabel("");
    setAmount("");
    setHawlStartDate("");
    setNote("");
    setByWeight(false);
    setGrams("");
    setPurity("1");
    setMetal("gold");
    setInForeign(false);
    setForeignAmount("");
    setFxRate("");
    setRateHint(null);
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (foreign && !(parseFloat(fxRate) > 0)) {
      setError(fmt(t.assets.rateNeeded, { currency, foreign: foreignCurrency }));
      return;
    }
    if (weighed && !(weightValue > 0)) {
      setError(perGram > 0 ? t.assets.weightNeeded : t.assets.priceNeeded[activeMetal ?? "gold"]);
      return;
    }
    setBusy(true);
    const body = {
      category,
      label,
      amount: weighed ? weightValue : foreign ? foreignValue : amount,
      // Fixed-portion categories always count in full.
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
      ? await sendJson(`/api/assets/${asset.id}`, "PATCH", body, t.assets.couldNotSaveThis)
      : await sendJson("/api/assets", "POST", body, t.assets.couldNotAddThis);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    if (!editing) reset();
    onSaved();
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {editing || !have ? null : (
        <fieldset>
          <legend className="label mb-2">{t.assets.whatIsIt}</legend>
          {/* The guide's tiles, in its order, as setup shows them too. */}
          <HaveTiles names={have.names} isOn={(k) => k === kind} onPick={pickKind} />
        </fieldset>
      )}
      {!editing && have && isGuideAlso(kind) && haveKind(kind).href ? (
        <HaveElsewhere kind={kind} line={have.pages[kind]} href={localePath(locale, haveKind(kind).href!)} />
      ) : null}
      {editing || holdable ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className={editing || allKinds ? "" : "hidden"}>
              <label className="label mb-1.5" htmlFor={`${idPrefix}-category`}>
                {t.assets.whatKind}
              </label>
              <select
                id={`${idPrefix}-category`}
                className="field"
                value={category}
                onChange={(e) => pickCategory(e.target.value)}
              >
                {GROUPS.map((g) => (
                  <optgroup key={g} label={t.assets.groups[g]}>
                    {CATEGORY_LIST.filter((c) => c.group === g).map((c) => (
                      <option key={c.key} value={c.key}>
                        {categoryWords(t, c.key).label}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
            <div>
              <label className="label mb-1.5" htmlFor={`${idPrefix}-label`}>
                {t.assets.nameIt}
              </label>
              <input
                id={`${idPrefix}-label`}
                className="field"
                dir="auto"
                placeholder={t.assets.namePlaceholder}
                value={label}
                maxLength={120}
                onChange={(e) => setLabel(e.target.value)}
                required
              />
            </div>
          </div>

          {weighable && (
            <div className="border border-dashed border-mist px-4 py-3">
              <label className="flex items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-pine"
                  checked={byWeight}
                  onChange={(e) => setByWeight(e.target.checked)}
                />
                {t.assets.byWeight[activeMetal ?? "gold"]}
              </label>
              {byWeight && (
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="label mb-1" htmlFor={`${idPrefix}-grams`}>
                      {t.assets.grams}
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
                    <label className="label mb-1" htmlFor={`${idPrefix}-purity`}>
                      {t.assets.purity}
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
                          {k.label === STERLING ? t.assets.sterling : k.label}
                        </option>
                      ))}
                    </datalist>
                  </div>
                  {category === "jewellery" ? (
                    <div>
                      <label className="label mb-1" htmlFor={`${idPrefix}-metal`}>
                        {t.assets.metal}
                      </label>
                      <select
                        id={`${idPrefix}-metal`}
                        className="field"
                        value={metal}
                        onChange={(e) => setMetal(e.target.value === "silver" ? "silver" : "gold")}
                      >
                        <option value="gold">{t.assets.metals.gold}</option>
                        <option value="silver">{t.assets.metals.silver}</option>
                      </select>
                    </div>
                  ) : null}
                  <p className="text-xs text-sage sm:col-span-3">
                    {perGram > 0
                      ? fmt(t.assets.perGram, { price: money(perGram), value: money(weightValue) })
                      : t.assets.setPriceFirst[activeMetal ?? "gold"]}
                  </p>
                </div>
              )}
            </div>
          )}

          {!weighed && (
            <div className="border border-dashed border-mist px-4 py-3">
              <label className="flex items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-pine"
                  checked={inForeign}
                  onChange={(e) => setInForeign(e.target.checked)}
                />
                {t.assets.foreign}
              </label>
              {inForeign && (
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="label mb-1" htmlFor={`${idPrefix}-fcur`}>
                      {t.assets.currency}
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
                    <label className="label mb-1" htmlFor={`${idPrefix}-famount`}>
                      {fmt(t.assets.amountIn, { currency: foreignCurrency || "…" })}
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
                  <div>
                    <label className="label mb-1" htmlFor={`${idPrefix}-rate`}>
                      <span dir="ltr">
                        1 {foreignCurrency || "…"} = ? {currency}
                      </span>
                    </label>
                    <input
                      id={`${idPrefix}-rate`}
                      type="number"
                      inputMode="decimal"
                      step="any"
                      min="0"
                      className="field nums"
                      value={fxRate}
                      onChange={(e) => setFxRate(e.target.value)}
                      required
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-3 sm:col-span-3">
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={() => void suggestRate()}
                      disabled={foreignCurrency.length !== 3}
                    >
                      {t.assets.lookUpRate}
                    </button>
                    <p className="text-xs text-sage">
                      {foreignValue > 0
                        ? `${fmt(t.assets.countsAs, { amount: money(foreignValue) })} `
                        : ""}
                      {rateHint ?? t.assets.rateHint}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {(category === "receivables" || category === "business_inventory") && (
            <p className="text-xs text-sage">
              {category === "receivables" ? t.assets.receivablesHint : t.assets.businessHint}
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            {!weighed && !foreign && (
              <div>
                <label id={`${idPrefix}-amount-label`} className="label mb-1.5" htmlFor={`${idPrefix}-amount`}>
                  {fmt(t.assets.amountIn, { currency })}
                </label>
                <div className="relative">
                  <input
                    id={`${idPrefix}-amount`}
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0"
                    className={"field nums" + (voice.supported ? " pe-12" : "")}
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    aria-describedby={voice.message ? `${idPrefix}-amount-heard` : undefined}
                    required
                  />
                  <SpeakButton voice={voice} labelId={`${idPrefix}-amount-label`} />
                </div>
                <SpeakStatus voice={voice} id={`${idPrefix}-amount-heard`} />
              </div>
            )}
            {meta.portionEditable && (
              <div>
                <label className="label mb-1.5" htmlFor={`${idPrefix}-portion`}>
                  {t.assets.portion}
                </label>
                <input
                  id={`${idPrefix}-portion`}
                  type="number"
                  inputMode="decimal"
                  step="0.05"
                  min="0"
                  max="1"
                  className="field nums"
                  value={portion}
                  onChange={(e) => setPortion(e.target.value)}
                  required
                />
              </div>
            )}
          </div>

          <details open={Boolean(asset?.hawlStartDate || asset?.note) || undefined}>
            <summary className="cursor-pointer text-sm text-pine hover:underline">
              {t.assets.noteOrDate}
            </summary>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label mb-1.5" htmlFor={`${idPrefix}-hawl`}>
                  {t.assets.reminderDate}
                </label>
                <input
                  id={`${idPrefix}-hawl`}
                  type="date"
                  className="field"
                  value={hawlStartDate}
                  onChange={(e) => setHawlStartDate(e.target.value)}
                />
                <p className="mt-1 text-xs text-sage">
                  {t.assets.reminderHelp}
                </p>
              </div>
              <div>
                <label className="label mb-1.5" htmlFor={`${idPrefix}-note`}>
                  {t.assets.note}
                </label>
                <input
                  id={`${idPrefix}-note`}
                  className="field"
                  dir="auto"
                  placeholder={t.assets.notePlaceholder}
                  value={note}
                  maxLength={400}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>
            </div>
          </details>

          <p className="rounded-card bg-porcelain px-3 py-2 text-xs leading-relaxed text-sage">
            {categoryWords(t, category, madhhab).note}
          </p>

          {error && (
            <p className="text-sm text-danger" role="alert">
              {error}
            </p>
          )}

        </>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {editing || holdable ? (
          <button type="submit" disabled={busy} className="btn-primary">
            {busy ? t.common.saving : editing ? t.common.save : t.assets.addIt}
          </button>
        ) : null}
        {onCancel && (
          <button type="button" className="btn-ghost" onClick={onCancel} disabled={busy}>
            {t.common.cancel}
          </button>
        )}
      </div>
    </form>
  );
}
