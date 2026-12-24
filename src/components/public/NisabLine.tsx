import { Money } from "@/components/home/Money";
import { formatMoney } from "@/lib/money";

export interface NisabLineLabels {
  /** "Above the nisab". */
  above: string;
  /** "Below the nisab: no zakat due yet". */
  below: string;
  /** "What counts". */
  counts: string;
  /** "Nisab (silver)", or gold. */
  nisab: string;
}

/**
 * What counts for zakat against the minimum (nisab), drawn as Home draws it:
 * the words and the sum first, then a bar whose fill is what counts and
 * whose ink tick is the nisab, named under it. Below the nisab the words and
 * the fill turn amber. One picture with one description for screen readers
 * (`description`), so the figures are not read twice.
 */
export default function NisabLine({
  net,
  nisab,
  currency,
  intl,
  labels,
  description,
  verdict = true,
  className = "",
}: {
  net: number;
  nisab: number;
  currency: string;
  intl: string;
  labels: NisabLineLabels;
  /** The same in words. Without one, the figures and the verdict are read out. */
  description?: string;
  /** False where the words above already say it ("Below the nisab: …"): the line then shows only the sums. */
  verdict?: boolean;
  className?: string;
}) {
  const above = net >= nisab;
  const top = Math.max(net, nisab, 1) * 1.1;
  const fill = Math.min(100, (Math.max(0, net) / top) * 100);
  const tick = Math.min(100, (nisab / top) * 100);
  // The nisab's name sits at its tick, reading away from the nearer end.
  const fromStart = tick <= 50;
  const said =
    description ??
    `${labels.counts}: ${formatMoney(net, currency, intl)}. ${labels.nisab}: ${formatMoney(nisab, currency, intl)}. ${above ? labels.above : labels.below}.`;

  return (
    <figure role="img" aria-label={said} className={className}>
      <div aria-hidden>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          {verdict ? (
            <p className={"text-label font-semibold " + (above ? "text-gain" : "text-warn")}>{above ? labels.above : labels.below}</p>
          ) : null}
          <p className="flex flex-wrap items-baseline gap-x-2 text-sm text-sage">
            {labels.counts}
            <Money amount={net} currency={currency} locale={intl} className="font-serif text-xl font-medium text-ink" />
          </p>
        </div>
        <div className="relative mt-2.5">
          <div className="bar">
            {fill > 0 ? (
              <span className={"bar-fill " + (above ? "bg-pine" : "bg-warn")} style={{ width: `${Math.max(fill, 1)}%` }} />
            ) : null}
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
          {labels.nisab} <Money amount={nisab} currency={currency} locale={intl} className="font-serif text-ink" />
        </p>
      </div>
    </figure>
  );
}
