"use client";

import { useState } from "react";
import Link from "next/link";
import { amountParam } from "@/lib/money";
import ReckoningStepNav from "@/components/ReckoningStepNav";
import AmountField from "@/components/AmountField";
import { useAppText, withParts } from "@/components/AppText";
import { fmt, localePath } from "@/i18n/config";
import { plainMoney } from "@/components/plain-money";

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
    <div className="max-w-2xl">
      <header>
        <p className="eyebrow">{fmt(k.stepEyebrow, { n: number(2), total: number(3) })}</p>
        <h1 className="mt-1 font-serif text-h1 text-ink md:text-h1-lg">{k.steps.envelopes}</h1>
        <p className="mt-3 max-w-prose text-base text-sage">
          {withParts(k.envelopes.intro, {
            link: (
              <Link
                href={localePath(locale, "/who-can-receive")}
                className="font-semibold text-pine underline decoration-pine/40 decoration-1 underline-offset-[0.2em] hover:decoration-pine"
              >
                {k.envelopes.seeWho}
              </Link>
            ),
          })}
        </p>
      </header>

      <div className="mt-8 sm:max-w-xs">
        <AmountField
          id="total"
          label={fmt(k.envelopes.total, { currency })}
          value={total}
          onChange={setTotal}
          required={false}
        />
      </div>

      {totalNum > 0 ? (
        <Link
          href={`/giving?type=zakat&amount=${amountParam(totalNum)}`}
          className="btn-primary mt-6 w-full px-6 sm:w-auto"
        >
          {fmt(k.envelopes.gave, { amount: plainMoney(totalNum, currency, intl) })}
        </Link>
      ) : null}

      <ReckoningStepNav current="envelopes" quietNext={totalNum > 0} />
    </div>
  );
}
