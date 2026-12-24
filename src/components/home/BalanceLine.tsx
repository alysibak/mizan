import { fmt } from "@/i18n/config";
import type { AppMessages } from "@/i18n/app/en";
import { Money } from "./Money";

/**
 * What counts for zakat against the minimum (nisab). Words and the sum come
 * first; the bar under them shows the two side by side: the fill is what
 * counts, the ink tick is the nisab, named under it. Below the nisab the
 * words and the fill turn amber.
 */
export default function BalanceLine({
  net,
  nisab,
  standard,
  currency,
  t,
  intl,
}: {
  net: number;
  nisab: number;
  standard: string;
  currency: string;
  t: AppMessages;
  intl: string;
}) {
  const b = t.home.balance;
  const above = net >= nisab;
  const top = Math.max(net, nisab, 1) * 1.1;
  const fill = Math.min(100, (Math.max(0, net) / top) * 100);
  const tick = Math.min(100, (nisab / top) * 100);
  const metal = standard === "gold" ? t.scale.gold : standard === "silver" ? t.scale.silver : standard;
  // The nisab's name sits at its tick, reading away from the nearer end.
  const fromStart = tick <= 50;

  return (
    <section aria-labelledby="balance-title">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="balance-title" className={"text-label font-semibold " + (above ? "text-gain" : "text-warn")}>
          {above ? b.above : b.below}
        </h2>
        <p className="flex flex-wrap items-baseline gap-x-2 text-sm text-sage">
          {b.counts}
          <Money amount={net} currency={currency} locale={intl} className="font-serif text-xl font-medium text-ink" />
        </p>
      </div>
      <div className="relative mt-2.5" aria-hidden>
        <div className="bar">
          {fill > 0 ? <span className={"bar-fill " + (above ? "bg-pine" : "bg-warn")} style={{ width: `${Math.max(fill, 1)}%` }} /> : null}
        </div>
        <span
          className="absolute -top-1 h-[18px] w-0.5 rounded-full bg-ink ring-2 ring-porcelain"
          style={{ insetInlineStart: `calc(${tick}% - 1px)` }}
        />
      </div>
      <p
        className={"mt-2 text-sm text-sage " + (fromStart ? "text-start" : "text-end")}
        style={fromStart ? { paddingInlineStart: `max(0px, calc(${tick}% - 1px))` } : { paddingInlineEnd: `calc(${100 - tick}% - 1px)` }}
      >
        {fmt(b.nisab, { standard: metal })}{" "}
        <Money amount={nisab} currency={currency} locale={intl} className="font-serif text-ink" />
      </p>
    </section>
  );
}
