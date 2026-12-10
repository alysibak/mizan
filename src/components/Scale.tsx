"use client";

import { formatMoney } from "@/lib/money";
import { fmt, LOCALE_INFO } from "@/i18n/config";
import { BalanceScale } from "@/components/public/BalanceScale";
import { useAppText } from "@/components/AppText";

// Signature element: wealth on one pan, nisab on the other.
export default function Scale({
  net,
  nisab,
  currency,
  standardLabel,
  variant = "panel",
}: {
  net: number;
  nisab: number;
  currency: string;
  standardLabel: string;
  /** "panel" sits open on the page; "framed" is a bordered block. */
  variant?: "panel" | "framed" | "hero";
}) {
  const { locale, t, intl } = useAppText();
  const dir = LOCALE_INFO[locale].dir;
  const above = net >= nisab && nisab > 0;
  const large = variant === "hero";
  const money = (n: number) => formatMoney(n, currency, intl, { whole: true });
  const standard = standardLabel === "gold" ? t.scale.gold : standardLabel === "silver" ? t.scale.silver : standardLabel;

  const inner = (
    <>
      {/* The same balance as on the public pages: savings against the minimum. */}
      <div className={"mx-auto " + (large ? "max-w-sm" : "max-w-[15rem]")}>
        <BalanceScale net={net} nisab={nisab} money={money} labels={{ you: "", nisab: "" }} bare />
      </div>

      {/* Each figure sits under its own pan: the drawing is left to right in every language. */}
      <div dir="ltr" className={"mt-2 grid grid-cols-2 gap-4 " + (large ? "mt-4" : "")}>
        <div dir={dir} className="min-w-0 text-left">
          <p className="label">{t.scale.counts}</p>
          <p
            className={
              "mt-1 break-words font-serif nums text-ink " + (large ? "text-3xl" : "text-xl sm:text-2xl")
            }
          >
            {money(net)}
          </p>
        </div>
        <div dir={dir} className="min-w-0 text-right">
          <p className="label">{fmt(t.scale.minimum, { standard })}</p>
          <p
            className={
              "mt-1 break-words font-serif nums text-brassDeep " + (large ? "text-3xl" : "text-xl sm:text-2xl")
            }
          >
            {money(nisab)}
          </p>
        </div>
      </div>

      <div className="my-4 balance-rule animate-rule-draw" />

      <p
        className={
          "text-center text-sm font-medium " + (above ? "text-gain" : "text-sage")
        }
      >
        {above ? t.scale.above : t.scale.below}
      </p>
    </>
  );

  if (variant === "framed") {
    return <div className="card p-6">{inner}</div>;
  }

  return <div className={large ? "" : "panel"}>{inner}</div>;
}
