"use client";

import { useState } from "react";
import Link from "next/link";
import { amountParam, formatMoney } from "@/lib/money";
import ReckoningStepNav from "@/components/ReckoningStepNav";
import { useAppText, withParts } from "@/components/AppText";
import { fmt, localePath } from "@/i18n/config";

/** Closing the year, step 2: give it, then say so. */
export default function EnvelopeTool({
  currency,
  defaultTotal = 0,
}: {
  currency: string;
  defaultTotal?: number;
}) {
  const [total, setTotal] = useState(defaultTotal > 0 ? String(defaultTotal) : "");
  const totalNum = parseFloat(total) || 0;
  const { t, intl, locale } = useAppText();
  const k = t.closeYear;
  const number = (n: number) => new Intl.NumberFormat(intl).format(n);

  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">{fmt(k.stepEyebrow, { n: number(2), total: number(3) })}</p>
        <h1 className="mt-1 font-serif text-3xl text-ink">{k.steps.envelopes}</h1>
        <p className="mt-2 max-w-xl text-base text-sage">
          {withParts(k.envelopes.intro, {
            link: (
              <Link href={localePath(locale, "/who-can-receive")} className="text-pine underline underline-offset-2">
                {k.envelopes.seeWho}
              </Link>
            ),
          })}
        </p>
      </header>

      <div className="max-w-xs">
        <label className="label mb-1.5" htmlFor="total">
          {fmt(k.envelopes.total, { currency })}
        </label>
        <input
          id="total"
          type="number"
          inputMode="decimal"
          min="0"
          step="0.01"
          className="field nums"
          value={total}
          onChange={(e) => setTotal(e.target.value)}
        />
      </div>

      {totalNum > 0 ? (
        <Link href={`/giving?type=zakat&amount=${amountParam(totalNum)}`} className="btn-primary">
          {fmt(k.envelopes.gave, { amount: formatMoney(totalNum, currency, intl) })}
        </Link>
      ) : null}

      <ReckoningStepNav current="envelopes" />
    </div>
  );
}
