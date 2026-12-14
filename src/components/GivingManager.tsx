"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatMoney } from "@/lib/money";
import { ASNAF } from "@/lib/asnaf";
import { parseGivingType, type GivingType } from "@/lib/giving";
import { localIsoDay, readableDay } from "@/lib/dates";
import { sendJson } from "@/lib/client-fetch";
import { useHydrated } from "@/lib/client-store";
import { useAppText, withParts } from "@/components/AppText";
import { SpeakButton, SpeakStatus, useSpokenAmount } from "@/components/SpeakAmount";
import { fmt, localePath } from "@/i18n/config";
import type { GivingRecord } from "@/db/schema";

const TYPE_TONE: Record<string, string> = {
  zakat: "text-pine",
  purification: "text-sage",
  fitr: "text-ink",
  sadaqah: "text-brassDeep",
};

export default function GivingManager({
  records,
  currency,
  defaultType = "zakat",
  defaultAmount,
  defaultAsnaf,
  cycleOutstanding = 0,
  cyclePayable = false,
  cleared = false,
}: {
  records: GivingRecord[];
  currency: string;
  defaultType?: GivingType;
  defaultAmount?: number;
  defaultAsnaf?: string | null;
  cycleOutstanding?: number;
  cyclePayable?: boolean;
  /** The last gift just covered the cycle (carried in the URL as ?cleared=1). */
  cleared?: boolean;
}) {
  const router = useRouter();
  const { locale, t, intl, dates } = useAppText();
  const g = t.give;
  const money = (n: number) => formatMoney(n, currency, intl);
  const typeName = (value: string) => g.types[parseGivingType(value) ?? "sadaqah"];
  const groupName = (key: string | null) =>
    key && Object.hasOwn(g.groups, key) ? g.groups[key as keyof typeof g.groups] : null;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justCleared, setJustCleared] = useState(cleared);
  // A gift that covers the year: its next step comes into view, wherever the
  // form was on the page.
  const clearedBox = useRef<HTMLElement>(null);
  useEffect(() => {
    if (justCleared) clearedBox.current?.scrollIntoView({ block: "center" });
  }, [justCleared]);
  const [type, setType] = useState<GivingType>(defaultType);
  const [amount, setAmount] = useState(defaultAmount != null ? String(defaultAmount) : "");
  const voice = useSpokenAmount(".", setAmount);
  // The viewer's own calendar day, set after mount so the server render (UTC)
  // never pre-fills tomorrow's date for someone west of Greenwich.
  const hydrated = useHydrated();
  const [pickedDate, setDate] = useState<string | null>(null);
  const date = pickedDate ?? (hydrated ? localIsoDay() : "");

  const recipients = [
    ...new Set(records.map((r) => r.recipient).filter((x): x is string => Boolean(x))),
  ];

  async function addRecord(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    setJustCleared(false);
    const formEl = e.currentTarget;
    const form = new FormData(formEl);
    const given = Number(form.get("amount"));
    const giftType = String(form.get("type"));
    const asnafRaw = String(form.get("asnaf") || "");
    const res = await sendJson(
      "/api/giving",
      "POST",
      {
        amount: form.get("amount"),
        type: giftType,
        asnaf: giftType === "zakat" && asnafRaw ? asnafRaw : null,
        recipient: form.get("recipient"),
        note: form.get("note"),
        date: form.get("date"),
      },
      g.couldNotSave,
    );
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    const clearedCycle =
      giftType === "zakat" &&
      cyclePayable &&
      cycleOutstanding > 0 &&
      given >= cycleOutstanding - 0.005;
    formEl.reset();
    setAmount("");
    setType(defaultType);
    setDate(null);
    // The page remounts this form when the prefilled amount leaves the URL,
    // so the "cycle cleared" note travels in the URL too.
    const params = new URLSearchParams();
    if (defaultType !== "zakat") params.set("type", defaultType);
    if (clearedCycle) params.set("cleared", "1");
    const q = params.size ? `/giving?${params}` : "/giving";
    setJustCleared(clearedCycle);
    router.replace(q, { scroll: !clearedCycle });
    router.refresh();
  }

  async function removeRecord(id: string, amount: string) {
    if (!window.confirm(fmt(g.removeConfirm, { amount }))) return;
    setError(null);
    const res = await sendJson(`/api/giving/${id}`, "DELETE", undefined, g.couldNotRemove);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-8">
      {justCleared && (
        <section ref={clearedBox} className="border border-pine/40 bg-pine/5 px-5 py-5">
          <p className="eyebrow text-pine">{t.year.allGiven}</p>
          <p className="mt-1 font-serif text-xl text-ink">{g.covered}</p>
          <p className="mt-1 text-sm text-sage">{t.home.closeIntro}</p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Link href="/year#freeze-year" className="btn-primary">
              {t.cycle.close}
            </Link>
            <button
              type="button"
              className="text-xs text-sage hover:text-ink"
              onClick={() => setJustCleared(false)}
            >
              {t.common.dismiss}
            </button>
          </div>
        </section>
      )}

      {cyclePayable && cycleOutstanding > 0 && !justCleared && (
        <section className="border border-mist px-5 py-4">
          <p className="text-sm text-sage">
            {withParts(g.stillLeft, {
              amount: <span className="nums text-ink">{money(cycleOutstanding)}</span>,
            })}
          </p>
        </section>
      )}

      <section className="card p-5">
        <h2 className="font-serif text-lg text-ink">{g.noteTitle}</h2>
        <form onSubmit={addRecord} className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label id="amount-label" className="label mb-1.5" htmlFor="amount">
                {fmt(g.amount, { currency })}
              </label>
              <div className="relative">
                <input
                  id="amount"
                  name="amount"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0.01"
                  className={"field nums" + (voice.supported ? " pe-12" : "")}
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  aria-describedby={voice.message ? "amount-heard" : undefined}
                  required
                />
                <SpeakButton voice={voice} labelId="amount-label" />
              </div>
              <SpeakStatus voice={voice} id="amount-heard" />
            </div>
            <div>
              <label className="label mb-1.5" htmlFor="type">
                {g.what}
              </label>
              <select
                id="type"
                name="type"
                className="field"
                value={type}
                onChange={(e) => setType(e.target.value as GivingType)}
              >
                <option value="zakat">{g.options.zakat}</option>
                <option value="fitr">{g.options.fitr}</option>
                <option value="purification">{g.options.purification}</option>
              </select>
            </div>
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
                className="field"
                required
              />
            </div>
          </div>

          {type === "fitr" && (
            <p className="text-xs text-sage">
              {withParts(g.fitrNote, {
                link: (
                  <Link href={localePath(locale, "/zakat-al-fitr")} className="text-pine hover:underline">
                    {g.workOutAmount}
                  </Link>
                ),
              })}
            </p>
          )}

          <details open={defaultAsnaf ? true : undefined}>
            <summary className="cursor-pointer text-sm text-pine hover:underline">
              {g.more}
            </summary>
            <div className="mt-3 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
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
                    list="past-recipients"
                    maxLength={120}
                  />
                  {recipients.length > 0 && (
                    <datalist id="past-recipients">
                      {recipients.map((name) => (
                        <option key={name} value={name} />
                      ))}
                    </datalist>
                  )}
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
                  />
                </div>
              </div>
              {type === "zakat" && (
                <div>
                  <label className="label mb-1.5" htmlFor="asnaf">
                    {g.group}
                  </label>
                  <select
                    id="asnaf"
                    name="asnaf"
                    className="field"
                    defaultValue={defaultAsnaf ?? ""}
                  >
                    <option value="">{g.notSaying}</option>
                    {ASNAF.map((a) => (
                      <option key={a.key} value={a.key}>
                        {g.groups[a.key]}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1.5 text-xs text-sage">
                    {withParts(g.groupsHelp, {
                      link: (
                        <Link href={localePath(locale, "/who-can-receive")} className="text-pine underline">
                          {g.seeGroups}
                        </Link>
                      ),
                    })}
                  </p>
                </div>
              )}
            </div>
          </details>

          {error && (
            <p className="text-sm text-danger" role="alert">
              {error}
            </p>
          )}

          <button type="submit" disabled={busy} className="btn-primary">
            {busy ? t.common.saving : g.save}
          </button>
        </form>
      </section>

      <section>
        <h2 className="mb-3 font-serif text-lg text-ink">
          {g.history}{" "}
          <span className="text-sm font-normal text-sage">({records.length})</span>
        </h2>
        {records.length === 0 ? (
          <p className="card p-5 text-sm text-sage">
            {g.empty}
          </p>
        ) : (
          <ul className="divide-y divide-mist overflow-hidden card">
            {records.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-4 p-4">
                <div className="min-w-0">
                  {/* Who and the note are the account's own words, in whatever language they were written. */}
                  <p className="truncate font-medium text-ink" dir="auto">
                    {r.recipient || typeName(r.type)}
                  </p>
                  <p className="text-xs text-sage">
                    {readableDay(r.date, dates)}
                    {groupName(r.asnaf) ? ` · ${groupName(r.asnaf)}` : ""}
                    {r.note ? (
                      <>
                        {" · "}
                        <bdi>{r.note}</bdi>
                      </>
                    ) : null}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-end">
                    <p className="font-medium text-ink nums">{money(r.amount)}</p>
                    <p className={"text-xs " + (TYPE_TONE[r.type] ?? "text-brassDeep")}>
                      {typeName(r.type)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeRecord(r.id, money(r.amount))}
                    className="-me-2 flex h-11 w-11 items-center justify-center text-xl leading-none text-sage transition hover:text-danger"
                    aria-label={fmt(g.removeLabel, {
                      type: typeName(r.type),
                      amount: money(r.amount),
                      date: readableDay(r.date, dates),
                    })}
                  >
                    &times;
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
