"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { Asset } from "@/db/schema";
import type { Madhhab } from "@/lib/madhhab";
import { metalFor, pricePerGram, valueByWeight } from "@/lib/metals";
import { toCents } from "@/lib/money";
import { sendJson } from "@/lib/client-fetch";
import { fmt } from "@/i18n/config";
import { categoryWords } from "@/i18n/app/formats";
import { useAppText } from "@/components/AppText";
import AmountField from "@/components/AmountField";
import type { AssetPrices } from "@/components/AssetForm";
import { Money } from "@/components/home/Money";
import { LineIcon } from "./kinds";
import { foreignNote, updatedNote, weightNote } from "./Register";
import { plainMoney } from "@/components/plain-money";
import { rememberBefore, type Totals } from "@/components/own/UpdateChange";

export type UpdateItem =
  | ({ type: "asset"; days: number | null } & Pick<
      Asset,
      "id" | "category" | "label" | "amount" | "grams" | "purity" | "metal" | "foreignCurrency" | "foreignAmount" | "fxRate"
    >)
  | { type: "debt"; days: number | null; id: string; label: string; amount: number; deductible: boolean };

type Saved = { amount: number; grams?: number | null; foreignAmount?: number | null };

/** What one step asks for: an amount, a weight, or an amount in another currency. */
function asks(item: UpdateItem): "amount" | "grams" | "foreign" {
  if (item.type === "asset" && item.grams) return "grams";
  if (item.type === "asset" && item.foreignCurrency && item.foreignAmount != null && item.fxRate) return "foreign";
  return "amount";
}

/** With a mouse and keyboard, the box is ready to type in; on a phone the keyboard waits to be asked for. */
const finePointer = () => window.matchMedia("(pointer: fine)").matches;

/**
 * Bringing What I own up to date, one line a screen: what it was last time,
 * and today's figure ready to type. "Same as before" says it was checked
 * without changing it; "Skip" leaves it be; "Finish" stops whenever you like.
 * Each step has its own address, so the back gesture goes to the line before.
 */
export default function UpdateFlow({
  items: start,
  currency,
  madhhab,
  prices,
  from,
  before,
}: {
  items: UpdateItem[];
  currency: string;
  madhhab: Madhhab;
  prices: AssetPrices;
  /** Came from closing the year's first step, and goes back there when done. */
  from?: "close";
  /** What the figures came to as the walk-through began. */
  before?: Totals;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const { t } = useAppText();
  const u = t.assets.update;
  const [items, setItems] = useState(start);
  const [done, setDone] = useState<ReadonlySet<string>>(() => new Set());
  const [moved, setMoved] = useState(false);

  const asked = Number(params.get("step"));
  const step = Number.isInteger(asked) && asked >= 1 && asked <= items.length ? asked : 1;
  const item = items[step - 1];

  function finish(count: number) {
    if (from === "close") return router.push("/tools/forgotten");
    // For What I own to say how the figures changed: kept in this tab, never in the address.
    if (count > 0 && before) rememberBefore(before);
    router.push(count > 0 ? `/assets?done=updated&n=${count}` : "/assets");
  }

  function next(count: number) {
    if (step >= items.length) return finish(count);
    setMoved(true);
    window.history.pushState(null, "", `/assets/update?step=${step + 1}${from ? `&from=${from}` : ""}`);
  }

  function saved(id: string, row: Saved) {
    setItems((all) => all.map((x) => (x.id === id ? ({ ...x, ...row, days: 0 } as UpdateItem) : x)));
    const now = new Set(done).add(id);
    setDone(now);
    next(now.size);
  }

  return (
    <div className="max-w-xl">
      <div className="flex items-center justify-between gap-4">
        <h1 className="min-w-0 text-label font-semibold text-sage">{t.home.own.update}</h1>
        <button
          type="button"
          onClick={() => finish(done.size)}
          className="-me-2 inline-flex min-h-[44px] items-center px-2 text-label font-semibold text-pine hover:text-ink"
        >
          {u.finish}
        </button>
      </div>
      <div className="mt-1 flex items-center gap-3">
        <p className="shrink-0 text-sm text-sage nums">{fmt(u.of, { n: step, total: items.length })}</p>
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-mist" aria-hidden>
          <div
            className="h-full rounded-full bg-pine transition-[width] duration-200 motion-reduce:transition-none"
            style={{ width: `${((step - 1) / items.length) * 100}%` }}
          />
        </div>
      </div>

      <Step
        key={`${step}-${item.id}`}
        item={item}
        moved={moved}
        currency={currency}
        madhhab={madhhab}
        prices={prices}
        onSaved={(row) => saved(item.id, row)}
        onSkip={() => next(done.size)}
      />
    </div>
  );
}

function Step({
  item,
  moved,
  currency,
  madhhab,
  prices,
  onSaved,
  onSkip,
}: {
  item: UpdateItem;
  /** Arrived from the step before, rather than opening the page. */
  moved: boolean;
  currency: string;
  madhhab: Madhhab;
  prices: AssetPrices;
  onSaved: (row: Saved) => void;
  onSkip: () => void;
}) {
  const { t, intl } = useAppText();
  const a = t.assets;
  const u = a.update;
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const box = useRef<HTMLDivElement>(null);

  // A new line: its top in view, and the box ready, or (on a phone) its
  // name read out.
  useEffect(() => {
    if (moved) window.scrollTo(0, 0);
    if (finePointer()) box.current?.querySelector("input")?.focus();
    else if (moved) heading.current?.focus();
  }, [moved]);

  const kind = asks(item);
  const typed = value.trim() !== "";

  async function save() {
    const n = typed ? Number(value) : null;
    if (n !== null && !(Number.isFinite(n) && n >= 0)) {
      setError(u.invalid);
      return;
    }
    setBusy(true);
    setError(null);
    // "Same as before" sends the figure it already has, so the day it was
    // checked moves to today.
    const body =
      item.type === "debt"
        ? { amount: n ?? item.amount }
        : kind === "grams"
          ? { grams: n ?? item.grams }
          : kind === "foreign"
            ? { foreignAmount: n ?? item.foreignAmount }
            : { amount: n ?? item.amount };
    const res = await sendJson<Saved>(
      item.type === "debt" ? `/api/liabilities/${item.id}` : `/api/assets/${item.id}`,
      "PATCH",
      body,
      t.common.couldNotSave,
    );
    if (!res.ok) {
      setBusy(false);
      setError(res.error);
      return;
    }
    onSaved(res.data);
  }

  const detail = [
    item.type === "debt" ? (item.deductible ? a.takenOff : a.notTakenOff) : categoryWords(t, item.category, madhhab).label,
    updatedNote(item.days, t, intl),
  ].filter(Boolean);
  // How last time's figure was reached, when it was not typed.
  const how =
    item.type === "asset" ? (kind === "grams" ? weightNote(item, t, intl) : kind === "foreign" ? foreignNote(item, intl, currency) : null) : null;
  const metal = item.type === "asset" ? metalFor(item.category, item.metal) : null;
  const preview =
    typed && item.type === "asset" && kind !== "amount"
      ? kind === "grams"
        ? valueByWeight(Number(value), item.purity ?? 1, metal ? pricePerGram(metal, prices) : 0)
        : toCents(Number(value) * (item.fxRate ?? 0))
      : null;
  const label =
    kind === "grams"
      ? u.gramsToday
      : fmt(u.today, { currency: kind === "foreign" && item.type === "asset" ? item.foreignCurrency! : currency });

  return (
    <form
      className="mt-8"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <div className="flex items-start gap-3">
        <LineIcon category={item.type === "debt" ? null : item.category} className="mt-2 h-6 w-6 shrink-0 text-sage" />
        <div className="min-w-0">
          <h2 id="update-name" ref={heading} tabIndex={-1} className="break-words font-serif text-h1 leading-tight text-ink outline-none">
            <bdi>{item.label}</bdi>
          </h2>
          <p className="mt-1 text-sm text-sage">{detail.join(" · ")}</p>
        </div>
      </div>

      <dl id="update-before" className="mt-6 flex flex-wrap items-baseline justify-between gap-x-4 border-y border-mist py-3">
        <dt className="text-label font-semibold text-sage">{u.before}</dt>
        <dd className="ms-auto text-end">
          <Money
            amount={item.type === "debt" ? -item.amount : item.amount}
            currency={currency}
            locale={intl}
            cents="always"
            className="whitespace-nowrap font-serif text-xl font-medium text-ink"
          />
          {how ? <span className="block text-sm text-sage nums">{how}</span> : null}
        </dd>
      </dl>

      <div ref={box} className="mt-6">
        <AmountField
          id={`update-${item.id}`}
          label={label}
          value={value}
          onChange={setValue}
          step={kind === "grams" ? "any" : "0.01"}
          placeholder={kind === "grams" ? "" : undefined}
          required={false}
          describedBy="update-name update-before"
        />
        {preview != null ? (
          <p className="mt-1.5 text-sm text-sage nums">{fmt(a.countsAs, { amount: plainMoney(preview, currency, intl) })}</p>
        ) : null}
      </div>

      {error ? (
        <p className="mt-4 text-base text-danger" role="alert">
          {error}
        </p>
      ) : null}

      {/* In the page, under the box: on a phone the keyboard would cover a
          bar at the foot of the screen, and a number pad has no return key. */}
      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
        <button type="submit" disabled={busy} className="btn-primary w-full sm:w-auto sm:min-w-[14rem]">
          {busy ? t.common.saving : typed ? t.common.save : u.same}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onSkip}
          className="inline-flex min-h-[44px] items-center text-label font-semibold text-pine hover:text-ink"
        >
          {u.skip}
        </button>
      </div>

      <p className="mt-12 border-t border-mist pt-3 text-sm">
        <Link href={`/assets/${item.id}`} className="inline-flex min-h-[44px] items-center font-semibold text-pine hover:text-ink">
          {u.everything}
        </Link>
      </p>
    </form>
  );
}
