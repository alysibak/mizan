"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Madhhab } from "@/lib/madhhab";
import type { HaveText } from "@/lib/have-kinds";
import { formatMoney, formatPercent, sumCents } from "@/lib/money";
import { sendJson } from "@/lib/client-fetch";
import type { Asset, Liability } from "@/db/schema";
import { fmt } from "@/i18n/config";
import type { AppMessages } from "@/i18n/app/en";
import { categoryWords } from "@/i18n/app/formats";
import { InEnglish, useAppText, withParts } from "./AppText";
import AssetImport from "./AssetImport";
import AssetForm from "./AssetForm";
import { readableDay } from "@/lib/dates";

function foreignNote(a: Asset, intl: string): string | null {
  if (!a.foreignCurrency || a.foreignAmount == null || !a.fxRate) return null;
  const rate = new Intl.NumberFormat(intl, { maximumFractionDigits: 6 }).format(a.fxRate);
  return `${formatMoney(a.foreignAmount, a.foreignCurrency, intl)} @ ${rate}`;
}

function weightNote(a: Asset, t: AppMessages, intl: string): string | null {
  if (!a.grams) return null;
  const purity = a.purity ?? 1;
  const metal = (a.metal ?? a.category) === "silver" ? "silver" : "gold";
  const number = new Intl.NumberFormat(intl, { maximumFractionDigits: 3, useGrouping: false });
  return fmt(t.assets.weight[metal], {
    grams: number.format(a.grams),
    purity: number.format(Math.round(purity * 1000) / 10),
  });
}

function LiabilityForm({
  liability,
  onSaved,
  onCancel,
}: {
  liability?: Liability;
  onSaved: () => void;
  onCancel?: () => void;
}) {
  const { t } = useAppText();
  const idPrefix = liability ? `liability-${liability.id}` : "liability-new";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const formEl = e.currentTarget;
    const form = new FormData(formEl);
    const body = {
      label: form.get("label"),
      amount: form.get("amount"),
      deductible: form.get("deductible") === "on",
    };
    const res = liability
      ? await sendJson(`/api/liabilities/${liability.id}`, "PATCH", body, t.assets.couldNotSaveDebt)
      : await sendJson("/api/liabilities", "POST", body, t.assets.couldNotAddDebt);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    if (!liability) formEl.reset();
    onSaved();
  }

  return (
    <form
      onSubmit={submit}
      className={
        liability
          ? "grid gap-3 sm:grid-cols-[1fr_auto_auto]"
          : "card mb-4 grid gap-3 p-4 sm:grid-cols-[1fr_auto_auto_auto] sm:items-end"
      }
    >
      <div>
        <label className="label mb-1.5" htmlFor={`${idPrefix}-label`}>
          {t.assets.whatItIs}
        </label>
        <input
          id={`${idPrefix}-label`}
          name="label"
          className="field"
          placeholder={t.assets.debtPlaceholder}
          defaultValue={liability?.label}
          maxLength={120}
          required
        />
      </div>
      <div>
        <label className="label mb-1.5" htmlFor={`${idPrefix}-amount`}>
          {t.assets.amount}
        </label>
        <input
          id={`${idPrefix}-amount`}
          name="amount"
          type="number"
          inputMode="decimal"
          step="0.01"
          min="0"
          className="field nums sm:w-32"
          placeholder="0.00"
          defaultValue={liability?.amount}
          required
        />
      </div>
      <label className="flex items-center gap-2 pb-2 text-sm text-sage sm:self-end">
        <input
          type="checkbox"
          name="deductible"
          defaultChecked={liability?.deductible ?? true}
          className="h-4 w-4 accent-pine"
        />
        {t.assets.takeOff}
      </label>
      <div className={"flex gap-2 " + (liability ? "sm:col-span-3" : "sm:self-end")}>
        <button
          type="submit"
          disabled={busy}
          className={liability ? "btn-primary" : "btn-ghost"}
        >
          {busy ? t.common.saving : liability ? t.common.save : t.assets.add}
        </button>
        {onCancel && (
          <button type="button" className="btn-ghost" onClick={onCancel} disabled={busy}>
            {t.common.cancel}
          </button>
        )}
      </div>
      {error && (
        <p className="text-sm text-danger sm:col-span-full" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

export default function AssetManager({
  assets,
  liabilities,
  currency,
  madhhab = "general",
  goldPricePerGram = 0,
  silverPricePerGram = 0,
  initialCategory,
  initialLabel,
  have,
}: {
  assets: Asset[];
  liabilities: Liability[];
  currency: string;
  madhhab?: Madhhab;
  goldPricePerGram?: number;
  silverPricePerGram?: number;
  initialCategory?: string;
  initialLabel?: string;
  /** "What do you have?" in the guide's words, for the add form's tiles. */
  have: HaveText;
}) {
  const router = useRouter();
  const { locale, intl, dates, t } = useAppText();
  const money = (amount: number) => formatMoney(amount, currency, intl);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingLiabilityId, setEditingLiabilityId] = useState<string | null>(null);
  const prices = { goldPricePerGram, silverPricePerGram };

  async function remove(kind: "assets" | "liabilities", id: string, label: string) {
    const question = kind === "assets" ? t.assets.removeAsset : t.assets.removeDebt;
    if (!window.confirm(fmt(question, { label }))) return;
    setError(null);
    const res = await sendJson(`/api/${kind}/${id}`, "DELETE", undefined, fmt(t.assets.couldNotRemove, { label }));
    if (!res.ok) {
      setError(res.error);
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-10">
      {error && (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      )}

      <section>
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-serif text-lg text-ink">
            {t.assets.addedSoFar}{" "}
            <span className="text-sm font-normal text-sage">({new Intl.NumberFormat(intl).format(assets.length)})</span>
          </h2>
          {assets.length > 0 ? (
            <p className="text-sm text-sage nums">
              {withParts(t.assets.totals, {
                total: money(sumCents(assets.map((a) => a.amount))),
                counts: (
                  <span className="text-ink">
                    {money(sumCents(assets.map((a) => a.amount * a.zakatablePortion)))}
                  </span>
                ),
              })}
            </p>
          ) : null}
        </div>
        {assets.length === 0 ? (
          <p className="border border-dashed border-mist p-5 text-sm text-sage">
            {t.assets.empty}
          </p>
        ) : (
          <ul className="divide-y divide-mist border-y border-mist">
            {assets.map((a) => {
              const kindName = categoryWords(t, a.category, madhhab).label;
              const zakatable = a.amount * a.zakatablePortion;
              const weight = weightNote(a, t, intl);
              if (editingId === a.id) {
                return (
                  <li key={a.id} className="space-y-3 py-4">
                    <AssetForm
                      asset={a}
                      currency={currency}
                      madhhab={madhhab}
                      prices={prices}
                      onSaved={() => {
                        setEditingId(null);
                        router.refresh();
                      }}
                      onCancel={() => setEditingId(null)}
                    />
                    <button type="button" className="btn-danger" onClick={() => remove("assets", a.id, a.label)}>
                      {fmt(t.assets.remove, { label: a.label })}
                    </button>
                  </li>
                );
              }
              // The kind is shown only when the name does not already say it.
              const same = kindName.toLocaleLowerCase(locale) === a.label.trim().toLocaleLowerCase(locale);
              const details = [
                same ? null : kindName,
                weight,
                foreignNote(a, intl),
                a.zakatablePortion < 1
                  ? a.zakatablePortion <= 0
                    ? t.assets.notCounted
                    : fmt(t.assets.onlyCounted, { percent: formatPercent(a.zakatablePortion, 0, intl) })
                  : null,
                a.hawlStartDate ? fmt(t.assets.reminderOn, { date: readableDay(a.hawlStartDate, dates) }) : null,
                a.note,
              ].filter(Boolean);
              return (
                <li key={a.id}>
                  {/* The whole row opens it for changes; removing is inside, away from a stray tap. */}
                  <button
                    type="button"
                    onClick={() => setEditingId(a.id)}
                    className="flex min-h-[3.5rem] w-full items-center justify-between gap-4 py-3 text-start transition hover:bg-mist/30"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-ink" dir="auto">{a.label}</span>
                      {details.length > 0 ? (
                        <span className="block text-xs text-sage">{details.join(" · ")}</span>
                      ) : null}
                    </span>
                    <span className="flex shrink-0 items-center gap-3">
                      <span className="text-end">
                        <span className="block font-medium text-ink nums">{money(a.amount)}</span>
                        {a.zakatablePortion < 1 && (
                          <span className="block text-xs text-brassDeep nums">
                            {fmt(t.assets.counted, { amount: money(zakatable) })}
                          </span>
                        )}
                      </span>
                      <span className="text-sm text-pine">{t.assets.edit}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {assets.some((a) => a.category === "receivables") ? (
        <p className="text-sm text-sage">
          {withParts(t.assets.forgive, {
            link: (
              <Link href="/tools/forgive" className="text-pine underline underline-offset-2">
                {t.assets.forgiveLink}
              </Link>
            ),
          })}
        </p>
      ) : null}

      <section className="card p-5">
        <h2 className="font-serif text-lg text-ink">{t.assets.addTitle}</h2>
        <div className="mt-4">
          <AssetForm
            currency={currency}
            madhhab={madhhab}
            prices={prices}
            initialCategory={initialCategory}
            initialLabel={initialLabel}
            have={have}
            onSaved={() => router.refresh()}
          />
        </div>
      </section>

      <section id="debts" className="scroll-mt-20">
        <h2 className="mb-1 font-serif text-lg text-ink">{t.assets.debtsTitle}</h2>
        <p className="mb-2 text-sm text-sage">
          {t.assets.debtsIntro}
        </p>
        <details className="mb-4 text-sm text-sage">
          <summary className="text-pine">{t.assets.longLoan}</summary>
          <p className="mt-1">
            {fmt(t.assets.longLoanBody, { takeOff: t.assets.takeOff })}
          </p>
        </details>

        <LiabilityForm onSaved={() => router.refresh()} />

        {liabilities.length > 0 && (
          <ul className="divide-y divide-mist border-y border-mist">
            {liabilities.map((l) => {
              if (editingLiabilityId === l.id) {
                return (
                  <li key={l.id} className="space-y-3 py-4">
                    <LiabilityForm
                      liability={l}
                      onSaved={() => {
                        setEditingLiabilityId(null);
                        router.refresh();
                      }}
                      onCancel={() => setEditingLiabilityId(null)}
                    />
                    <button type="button" className="btn-danger" onClick={() => remove("liabilities", l.id, l.label)}>
                      {fmt(t.assets.remove, { label: l.label })}
                    </button>
                  </li>
                );
              }
              return (
                <li key={l.id}>
                  <button
                    type="button"
                    onClick={() => setEditingLiabilityId(l.id)}
                    className="flex min-h-[3.5rem] w-full items-center justify-between gap-4 py-3 text-start transition hover:bg-mist/30"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-ink" dir="auto">{l.label}</span>
                      <span className="block text-xs text-sage">{l.deductible ? t.assets.takenOff : t.assets.notTakenOff}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-3">
                      <span className={"font-medium nums " + (l.deductible ? "text-danger" : "text-sage")}>
                        {l.deductible ? "−" : ""}
                        {money(l.amount)}
                      </span>
                      <span className="text-sm text-pine">{t.assets.edit}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Importing a spreadsheet is not translated yet. */}
      <InEnglish>
        <AssetImport currency={currency} madhhab={madhhab} />
      </InEnglish>
    </div>
  );
}
