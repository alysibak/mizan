"use client";

import { useState } from "react";
import type { Liability } from "@/db/schema";
import { sendJson } from "@/lib/client-fetch";
import { fmt } from "@/i18n/config";
import { useAppText } from "@/components/AppText";
import AmountField from "@/components/AmountField";
import BottomBar from "@/components/BottomBar";

/**
 * A debt you owe, added or changed. What is due soon is taken off what
 * counts; a long loan is the person's own call, and the box says so.
 */
export default function DebtForm({ debt, onSaved }: { debt?: Liability; onSaved: (row: Liability) => void }) {
  const { t } = useAppText();
  const a = t.assets;
  const idPrefix = debt ? `liability-${debt.id}` : "liability-new";
  const [label, setLabel] = useState(debt?.label ?? "");
  const [amount, setAmount] = useState(debt ? String(debt.amount) : "");
  const [deductible, setDeductible] = useState(debt?.deductible ?? true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const body = { label, amount, deductible };
    const res = debt
      ? await sendJson<Liability>(`/api/liabilities/${debt.id}`, "PATCH", body, a.couldNotSaveDebt)
      : await sendJson<Liability>("/api/liabilities", "POST", body, a.couldNotAddDebt);
    if (!res.ok) {
      setBusy(false);
      setError(res.error);
      return;
    }
    onSaved(res.data);
  }

  return (
    <form onSubmit={submit} className="max-w-xl">
      <p className="text-base text-sage">{a.debtsIntro}</p>
      <div className="mt-6 space-y-5">
        <div>
          <label className="label mb-1.5" htmlFor={`${idPrefix}-label`}>
            {a.whatItIs}
          </label>
          <input
            id={`${idPrefix}-label`}
            className="field"
            dir="auto"
            placeholder={a.debtPlaceholder}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            maxLength={120}
            required
          />
        </div>
        <AmountField id={`${idPrefix}-amount`} label={a.amount} value={amount} onChange={setAmount} />
        <div className="border-t border-mist pt-3">
          <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-base text-ink">
            <input
              type="checkbox"
              className="h-5 w-5 shrink-0 accent-pine"
              checked={deductible}
              onChange={(e) => setDeductible(e.target.checked)}
            />
            {a.takeOff}
          </label>
          <details className="group">
            <summary className="flex list-none items-center justify-between gap-4 text-base text-pine hover:text-ink [&::-webkit-details-marker]:hidden">
              {a.longLoan}
              <span aria-hidden className="text-xl leading-none transition-transform group-open:rotate-45">+</span>
            </summary>
            <p className="mb-2 ms-2.5 mt-1 border-s-2 border-mist ps-5 text-base text-sage">
              {fmt(a.longLoanBody, { takeOff: a.takeOff })}
            </p>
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
          {busy ? t.common.saving : debt ? t.common.save : a.addIt}
        </button>
      </BottomBar>
    </form>
  );
}
