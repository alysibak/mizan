"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { GivingRecord } from "@/db/schema";
import { ASNAF } from "@/lib/asnaf";
import { localIsoDay } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { type GivingType } from "@/lib/giving";
import { sendJson } from "@/lib/client-fetch";
import { useHydrated } from "@/lib/client-store";
import { fmt, localePath } from "@/i18n/config";
import { useAppText, withParts } from "@/components/AppText";
import AmountField from "@/components/AmountField";
import BottomBar from "@/components/BottomBar";

/** The kinds a gift can be noted as. Sadaqah is given and let go, so it is offered only on a gift already noted as one. */
const NOTED: GivingType[] = ["zakat", "fitr", "purification"];

/**
 * Noting a gift, or changing one: how much, what it was, the day, and (if
 * you like) who it went to. Saving goes back to What you gave.
 */
export default function GiftForm({
  gift,
  currency,
  recipients,
  defaultType = "zakat",
  defaultAmount,
  defaultAsnaf,
  outstanding = 0,
  payable = false,
}: {
  /** The gift being changed; omit to note a new one. */
  gift?: GivingRecord;
  currency: string;
  /** Names noted before, offered as you type. */
  recipients: string[];
  defaultType?: GivingType;
  defaultAmount?: number;
  defaultAsnaf?: string | null;
  /** This year's zakat still to give, and whether its day has come. */
  outstanding?: number;
  payable?: boolean;
}) {
  const router = useRouter();
  const { locale, t, intl } = useAppText();
  const g = t.give;
  const [amount, setAmount] = useState(gift ? String(gift.amount) : defaultAmount != null ? String(defaultAmount) : "");
  const [type, setType] = useState<GivingType>((gift?.type as GivingType) ?? defaultType);
  const [recipient, setRecipient] = useState(gift?.recipient ?? "");
  const [note, setNote] = useState(gift?.note ?? "");
  const [asnaf, setAsnaf] = useState(gift?.asnaf ?? defaultAsnaf ?? "");
  // The viewer's own calendar day, set after mount so the server render (UTC)
  // never pre-fills tomorrow's date for someone west of Greenwich.
  const hydrated = useHydrated();
  const [pickedDate, setDate] = useState<string | null>(gift?.date ?? null);
  const date = pickedDate ?? (hydrated ? localIsoDay() : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const kinds: GivingType[] = gift?.type === "sadaqah" ? [...NOTED, "sadaqah"] : NOTED;
  const label = (k: GivingType) => (k === "sadaqah" ? g.types.sadaqah : g.options[k]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    // The whole gift is sent, changing it as when noting it.
    const body = {
      amount,
      type,
      asnaf: type === "zakat" && asnaf ? asnaf : null,
      recipient,
      note,
      date,
    };
    const res = gift
      ? await sendJson<GivingRecord>(`/api/giving/${gift.id}`, "PATCH", body, g.couldNotSave)
      : await sendJson<GivingRecord>("/api/giving", "POST", body, g.couldNotSave);
    if (!res.ok) {
      setBusy(false);
      setError(res.error);
      return;
    }
    // Back to the list, which says what was done; a gift that covers what was
    // left of the year's zakat is told there, where the year's figures are.
    const id = res.data.id;
    router.push(gift ? `/giving?done=saved&id=${id}#gift-${id}` : `/giving?done=noted&id=${id}`);
  }

  return (
    <form onSubmit={submit} className="max-w-xl">
      {/* What is left of the year's zakat, as a guide to the amount; not when
          the amount came filled in with it. */}
      {!gift && payable && outstanding > 0 && type === "zakat" && defaultAmount == null ? (
        <p className="mb-6 text-base text-sage">
          {withParts(g.stillLeft, {
            amount: <span className="font-serif font-medium text-ink nums">{formatMoney(outstanding, currency, intl)}</span>,
          })}
        </p>
      ) : null}

      <div className="space-y-6">
        <AmountField id="amount" name="amount" label={fmt(g.amount, { currency })} value={amount} onChange={setAmount} min="0.01" />

        <fieldset>
          <legend className="label mb-1.5">{g.what}</legend>
          <div className="card overflow-hidden">
            {kinds.map((k) => (
              <label
                key={k}
                className="flex min-h-[52px] cursor-pointer items-center gap-3 border-b border-mist px-4 py-2 text-base text-ink last:border-b-0 has-[:checked]:font-semibold"
              >
                <input
                  type="radio"
                  name="type"
                  value={k}
                  checked={type === k}
                  onChange={() => setType(k)}
                  className="h-5 w-5 shrink-0 accent-pine"
                />
                <span className="min-w-0">{label(k)}</span>
              </label>
            ))}
          </div>
          {type === "fitr" ? (
            <p className="mt-2 text-sm text-sage">
              {withParts(g.fitrNote, {
                link: (
                  <Link href={localePath(locale, "/zakat-al-fitr")} className="text-pine underline underline-offset-2">
                    {g.workOutAmount}
                  </Link>
                ),
              })}
            </p>
          ) : null}
        </fieldset>

        <div>
          <label className="label mb-1.5" htmlFor="date">
            {g.date}
          </label>
          <input
            id="date"
            name="date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="field sm:max-w-[16rem]"
            required
          />
        </div>

        <details open={Boolean(gift?.recipient || gift?.note || gift?.asnaf || defaultAsnaf) || undefined} className="group border-t border-mist pt-1">
          <summary className="flex list-none items-center justify-between gap-4 text-base text-pine hover:text-ink [&::-webkit-details-marker]:hidden">
            {g.more}
            <span aria-hidden className="text-xl leading-none transition-transform group-open:rotate-45">+</span>
          </summary>
          <div className="mb-2 ms-2.5 mt-2 space-y-4 border-s-2 border-mist ps-5">
            <div>
              <label className="label mb-1.5" htmlFor="recipient">
                {g.who}
              </label>
              <input
                id="recipient"
                name="recipient"
                dir="auto"
                className="field"
                placeholder={g.whoPlaceholder}
                list={recipients.length ? "past-recipients" : undefined}
                maxLength={120}
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
              />
              {recipients.length > 0 ? (
                <datalist id="past-recipients">
                  {recipients.map((name) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>
              ) : null}
            </div>
            <div>
              <label className="label mb-1.5" htmlFor="note">
                {g.note}
              </label>
              <input
                id="note"
                name="note"
                dir="auto"
                className="field"
                placeholder={g.notePlaceholder}
                maxLength={400}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
            {type === "zakat" ? (
              <div>
                <label className="label mb-1.5" htmlFor="asnaf">
                  {g.group}
                </label>
                <select id="asnaf" name="asnaf" className="field" value={asnaf} onChange={(e) => setAsnaf(e.target.value)}>
                  <option value="">{g.notSaying}</option>
                  {ASNAF.map((x) => (
                    <option key={x.key} value={x.key}>
                      {g.groups[x.key]}
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-sm text-sage">
                  {withParts(g.groupsHelp, {
                    link: (
                      <Link href={localePath(locale, "/who-can-receive")} className="text-pine underline underline-offset-2">
                        {g.seeGroups}
                      </Link>
                    ),
                  })}
                </p>
              </div>
            ) : null}
          </div>
        </details>

        {error ? (
          <p className="text-base text-danger" role="alert">
            {error}
          </p>
        ) : null}
      </div>

      <BottomBar>
        <button type="submit" disabled={busy} className="btn-primary w-full md:w-auto">
          {busy ? t.common.saving : gift ? t.common.save : g.save}
        </button>
      </BottomBar>
    </form>
  );
}
