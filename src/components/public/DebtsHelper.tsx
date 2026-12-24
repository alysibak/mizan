"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import CalendarButton from "@/components/CalendarButton";
import { CurrencySelect, useVisitorCurrency } from "@/components/public/VisitorCurrency";
import ShareButton, { type ShareLabels } from "@/components/public/ShareButton";
import { withParts } from "@/i18n/app/formats";
import { MoneyInput } from "@/components/ZakatCalculator";
import { IconChevron, IconOpenHand, IconOwed } from "@/components/icons";
import {
  CALC_STORAGE_KEY,
  emptyDraft,
  parseAmount,
  parseDraft,
  readerMark,
  typedNumber,
} from "@/lib/calculator";
import { readStoredValue, setStoredValue, useHydrated, useStoredValue } from "@/lib/client-store";
import { hawlCalendar } from "@/lib/ics";
import { formatMoney } from "@/lib/money";
import { readableDay } from "@/lib/dates";
import { LOCALE_INFO, fmt, localePath, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import {
  DEBTS_KEY,
  debtTotals,
  dueState,
  leftOn,
  newNote,
  noteText,
  parseDebts,
  payPart,
  sayWho,
  serializeDebts,
  type DebtKind,
  type DebtNote,
} from "@/lib/debts";

export type DebtWords = Messages["debtsPage"]["helper"];

/** What the parts below need to write their words, money and dates. */
interface Say {
  w: DebtWords;
  locale: Locale;
  intl: string;
  money: (n: number) => string;
  /** A YYYY-MM-DD day as the page's language writes it. */
  day: (iso: string) => string;
  /** The note to send, in the page's language. */
  note: (n: DebtNote) => string;
}

/**
 * Who owes you, and who you owe, written down in seconds: two big buttons,
 * an amount, and a note ready to send to the other person. Kept on this
 * phone only; sending the note is the visitor's own choice.
 */
export default function DebtsHelper({
  share,
  words: w,
  locale = "en",
  fileLabel,
}: {
  share: ShareLabels;
  words: DebtWords;
  locale?: Locale;
  /** On Android, the calendar file's smaller link under Google Calendar's. */
  fileLabel?: string;
}) {
  const intl = LOCALE_INFO[locale].intl;
  const hydrated = useHydrated();
  const [currency, setCurrency] = useVisitorCurrency();
  const notes = parseDebts(useStoredValue(DEBTS_KEY));
  const save = (next: DebtNote[]) => setStoredValue(DEBTS_KEY, serializeDebts(next));
  const [adding, setAdding] = useState<DebtKind | null>(null);
  const [justSaved, setJustSaved] = useState<string | null>(null);
  const [changingCurrency, setChangingCurrency] = useState(false);
  const money = (n: number) => formatMoney(n, currency, intl);
  const day = (iso: string) => readableDay(iso, intl);
  const say: Say = { w, locale, intl, money, day, note: (n) => noteText(n, money, w.note, day) };
  const path = localePath(locale, "/debts");
  const totals = debtTotals(notes);
  const today = new Date();
  const open = notes.filter((n) => leftOn(n) > 0);
  const settled = notes.filter((n) => leftOn(n) <= 0);
  const saved = notes.find((n) => n.id === justSaved) ?? null;

  function update(id: string, change: (n: DebtNote) => DebtNote | null) {
    save(
      notes.flatMap((n) => {
        if (n.id !== id) return [n];
        const changed = change(n);
        return changed ? [changed] : [];
      }),
    );
  }

  return (
    <div className="space-y-8">
      <section aria-labelledby="debts-add" className="space-y-4">
        <h2 id="debts-add" className="sr-only">
          {w.add}
        </h2>
        <div className="fit-grid gap-y-3 [--fit-gap:0.75rem] sm:[--fit-cols:2]">
          <BigChoice
            on={adding === "lent"}
            label={w.owesMe}
            Icon={IconOwed}
            onClick={() => {
              setAdding("lent");
              setJustSaved(null);
            }}
          />
          <BigChoice
            on={adding === "borrowed"}
            label={w.iOwe}
            Icon={IconOpenHand}
            onClick={() => {
              setAdding("borrowed");
              setJustSaved(null);
            }}
          />
        </div>

        {adding ? (
          <AddForm
            kind={adding}
            currency={currency}
            say={say}
            onCancel={() => setAdding(null)}
            onSave={(fields) => {
              const { id, ...rest } = fields;
              const note = newNote({ kind: adding, ...rest }, new Date(), id);
              save([note, ...notes]);
              setAdding(null);
              setJustSaved(note.id);
            }}
          />
        ) : null}

        {saved ? (
          <div className="border-s-2 border-pine py-1 ps-4" role="status">
            <p className="font-serif text-xl text-ink">{w.saved}</p>
            <p className="mt-1 text-base text-sage">{sayWho(w.sendToo, saved.who)}</p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <ShareButton label={sayWho(w.sendTo, saved.who)} text={say.note(saved)} path={path} labels={share} />
              {saved.due ? <RemindButton note={saved} say={say} fileLabel={fileLabel} /> : null}
            </div>
          </div>
        ) : null}

        {hydrated ? (
          <p className="text-sm text-sage">
            {fmt(w.amountsIn, { currency })}{" "}
            <button
              type="button"
              className="inline-flex min-h-[44px] items-center text-pine underline underline-offset-2"
              onClick={() => setChangingCurrency((c) => !c)}
              aria-expanded={changingCurrency}
            >
              {w.change}
            </button>{" "}
            · {w.staysHere}
          </p>
        ) : null}
        {changingCurrency ? (
          <div className="max-w-xs">
            <CurrencySelect value={currency} onChange={setCurrency} label={w.currency} />
          </div>
        ) : null}
      </section>

      {open.length ? (
        <section aria-labelledby="debts-open" className="space-y-3">
          <h2 id="debts-open" className="font-serif text-h2 text-ink">
            {w.openTitle}
          </h2>
          <p className="flex flex-wrap gap-x-6 gap-y-1 text-base">
            {totals.owedToYou > 0 ? (
              <span>
                {withParts(w.owedToYou, { amount: <strong className="nums text-pine">{money(totals.owedToYou)}</strong> })}
              </span>
            ) : null}
            {totals.youOwe > 0 ? (
              <span>
                {withParts(w.youOwe, { amount: <strong className="nums text-ink">{money(totals.youOwe)}</strong> })}
              </span>
            ) : null}
          </p>
          <ul className="space-y-3">
            {open.map((n) => (
              <NoteCard
                key={n.id}
                note={n}
                say={say}
                path={path}
                fileLabel={fileLabel}
                currency={currency}
                today={today}
                share={share}
                update={update}
              />
            ))}
          </ul>
        </section>
      ) : null}

      {totals.owedToYou > 0 || totals.youOwe > 0 ? (
        <ForZakat owedToYou={totals.owedToYou} youOwe={totals.youOwe} currency={currency} say={say} />
      ) : null}

      {settled.length ? (
        <details className="group border-t border-mist pt-2">
          <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold text-ink [&::-webkit-details-marker]:hidden">
            {fmt(w.settled, { count: new Intl.NumberFormat(intl).format(settled.length) })}
            <IconChevron className="h-5 w-5 shrink-0 text-sage transition-transform group-open:rotate-180" />
          </summary>
          <ul className="mt-3 divide-y divide-mist border-y border-mist">
            {settled.map((n) => (
              <li key={n.id} className="flex min-h-[52px] items-center justify-between gap-3 py-1.5 text-base">
                <span className="min-w-0 text-ink">
                  {sayWho(n.kind === "lent" ? w.owedYou : w.youOwed, n.who)}{" "}
                  <span className="nums">{money(parseAmount(n.amount, "."))}</span>
                  <span className="text-sage"> · {n.status === "forgiven" ? w.forgiven : w.paidBack}</span>
                </span>
                <button
                  type="button"
                  className="inline-flex min-h-[44px] shrink-0 items-center text-label text-sage underline decoration-sage/40 underline-offset-4 hover:text-danger"
                  aria-label={sayWho(w.removeLabel, n.who)}
                  onClick={() => update(n.id, () => null)}
                >
                  {w.remove}
                </button>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}

function BigChoice({
  on,
  label,
  Icon,
  onClick,
}: {
  on: boolean;
  label: string;
  Icon: (p: { className?: string }) => React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={
        "tile min-h-[112px] text-lg " + (on ? "tile-on" : "")
      }
    >
      <Icon />
      <span>{label}</span>
    </button>
  );
}

function AddForm({
  kind,
  currency,
  say,
  onSave,
  onCancel,
}: {
  kind: DebtKind;
  currency: string;
  say: Say;
  onSave: (fields: { id: string; who: string; amount: string; due: string }) => void;
  onCancel: () => void;
}) {
  const [amount, setAmount] = useState("");
  const [who, setWho] = useState("");
  const [due, setDue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { w, intl } = say;
  // Typed the reader's way; kept as a plain number.
  const mark = readerMark(intl);

  // Straight to the amount: the one thing that must be typed.
  useEffect(() => {
    document.getElementById("debt-amount")?.focus();
  }, [kind]);

  return (
    <form
      className="card space-y-5 px-gutter py-5 sm:p-6"
      onSubmit={(e) => {
        e.preventDefault();
        const typed = parseAmount(amount, mark);
        if (!(typed > 0)) {
          setError(w.mustType);
          return;
        }
        onSave({ id: `d${Date.now().toString(36)}`, who, amount: typedNumber(typed, "."), due });
      }}
    >
      <MoneyInput id="debt-amount" label={w.howMuch} currency={currency} value={amount} onChange={setAmount} intl={intl} decimal={mark} />
      <div>
        <label className="label mb-1.5" htmlFor="debt-who">
          {kind === "lent" ? w.whoOwesYou : w.whoDoYouOwe}
        </label>
        <input
          id="debt-who"
          className="field"
          autoComplete="off"
          maxLength={60}
          placeholder={w.whoExample}
          value={who}
          onChange={(e) => setWho(e.target.value)}
        />
      </div>
      <details className="group">
        <summary className="inline-flex min-h-[44px] cursor-pointer list-none items-center gap-1.5 text-label font-semibold text-pine [&::-webkit-details-marker]:hidden">
          {w.addDate}
          <IconChevron className="h-4 w-4 transition-transform group-open:rotate-180" />
        </summary>
        <div className="mt-2 max-w-xs">
          <label className="label mb-1.5" htmlFor="debt-due">
            {w.payBy}
          </label>
          <input id="debt-due" type="date" className="field" value={due} onChange={(e) => setDue(e.target.value)} />
        </div>
      </details>
      {error ? (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn-primary px-6">
          {w.add}
        </button>
        <button type="button" className="inline-flex min-h-[44px] items-center text-label font-medium text-sage underline decoration-sage/40 underline-offset-4 hover:text-ink" onClick={onCancel}>
          {w.cancel}
        </button>
      </div>
    </form>
  );
}

function NoteCard({
  note,
  say,
  path,
  fileLabel,
  currency,
  today,
  share,
  update,
}: {
  note: DebtNote;
  say: Say;
  path: string;
  fileLabel?: string;
  currency: string;
  today: Date;
  share: ShareLabels;
  update: (id: string, change: (n: DebtNote) => DebtNote | null) => void;
}) {
  const [paying, setPaying] = useState(false);
  const [part, setPart] = useState("");
  const [forgiving, setForgiving] = useState(false);
  const { w, intl, money, day } = say;
  const mark = readerMark(intl);
  const state = dueState(note, today);
  const left = leftOn(note);
  const whole = parseAmount(note.amount, ".");
  const title = sayWho(note.kind === "lent" ? w.owesYou : w.youOweThem, note.who);

  return (
    <li className="card p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="text-base font-semibold text-ink">{title}</p>
        <p className="font-serif text-2xl text-ink nums">{money(left)}</p>
      </div>
      <p className="mt-1 text-sm text-sage">
        {left < whole ? `${fmt(w.paidOf, { paid: money(whole - left), whole: money(whole) })} · ` : ""}
        {fmt(w.written, { date: day(note.made) })}
        {note.due ? (
          <>
            {" · "}
            <span className={state === "late" ? "font-medium text-danger" : state === "soon" ? "font-medium text-warn" : ""}>
              {fmt(state === "late" ? w.wasDue : w.due, { date: day(note.due) })}
            </span>
          </>
        ) : null}
      </p>

      {paying ? (
        <form
          className="mt-3 flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const amount = parseAmount(part, mark);
            if (amount > 0) update(note.id, (n) => payPart(n, amount));
            setPaying(false);
            setPart("");
          }}
        >
          <div className="min-w-0 flex-1">
            <MoneyInput
              id={`pay-${note.id}`}
              label={w.howMuchBack}
              currency={currency}
              value={part}
              onChange={setPart}
              intl={intl}
              decimal={mark}
            />
          </div>
          <button type="submit" className="btn-primary">
            {w.save}
          </button>
          <button type="button" className="inline-flex min-h-[44px] items-center text-label font-medium text-sage underline decoration-sage/40 underline-offset-4 hover:text-ink" onClick={() => setPaying(false)}>
            {w.cancel}
          </button>
        </form>
      ) : forgiving ? (
        <div className="mt-3 border-s-2 border-brass ps-4">
          <p className="text-base text-ink">{w.verse}</p>
          <div className="mt-2 flex flex-wrap gap-3">
            <button
              type="button"
              className="btn-primary"
              onClick={() => update(note.id, (n) => ({ ...n, status: "forgiven" }))}
            >
              {fmt(w.forgiveLeft, { amount: money(left) })}
            </button>
            <button type="button" className="inline-flex min-h-[44px] items-center text-label font-medium text-sage underline decoration-sage/40 underline-offset-4 hover:text-ink" onClick={() => setForgiving(false)}>
              {w.notNow}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn-ghost"
            onClick={() => update(note.id, (n) => ({ ...n, paid: n.amount, status: "paid" }))}
          >
            {w.allBack}
          </button>
          <button type="button" className="btn-ghost" onClick={() => setPaying(true)}>
            {w.someBack}
          </button>
          {note.kind === "lent" ? (
            <button type="button" className="btn-ghost" onClick={() => setForgiving(true)}>
              {w.forgive}
            </button>
          ) : null}
          {note.due ? <RemindButton note={note} say={say} fileLabel={fileLabel} /> : null}
          <ShareButton label={w.sendNote} text={say.note(note)} path={path} labels={share} />
        </div>
      )}
    </li>
  );
}

/** A calendar reminder on the pay-back day. */
function RemindButton({ note, say, fileLabel }: { note: DebtNote; say: Say; fileLabel?: string }) {
  const { w, locale, day } = say;
  // The words of the calendar file, in the page's language; ics escapes them.
  const summary = sayWho(note.kind === "lent" ? w.reminder.theyPay : w.reminder.youPay, note.who);
  const description = () =>
    `${say.note(note)} ${fmt(w.reminder.open, { link: String(new URL(localePath(locale, "/debts"), window.location.origin)) })}`;
  function remind() {
    const ics = hawlCalendar({
      dueDay: note.due,
      calendarLabel: "lunar",
      uid: `debt-${note.id}`,
      summary,
      description: description(),
    });
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "pay-back-reminder.ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
    // Revoking at once can cancel the download in Safari and Firefox.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <CalendarButton
      className="btn-ghost"
      label={fmt(w.remindOn, { date: day(note.due) })}
      onDownload={remind}
      // One day: on Android, the same event through Google Calendar's link.
      event={() => ({ title: summary, day: note.due, details: description() })}
      googleLabel={w.google}
      fileLabel={fileLabel}
    />
  );
}

/** What the notes mean for zakat, and a tap to use them in this year's figures. */
function ForZakat({
  owedToYou,
  youOwe,
  currency,
  say,
}: {
  owedToYou: number;
  youOwe: number;
  currency: string;
  say: Say;
}) {
  const { w, locale, money } = say;
  const z = w.zakat;
  const [done, setDone] = useState(false);
  const draft = parseDraft(readStoredValue(CALC_STORAGE_KEY));
  const otherCurrency = draft && draft.currency !== currency ? draft.currency : null;

  function use() {
    const d = draft ?? emptyDraft(currency, ".");
    const asTyped = (n: number) => typedNumber(n, d.decimal);
    setStoredValue(
      CALC_STORAGE_KEY,
      JSON.stringify({ ...d, amounts: { ...d.amounts, receivables: asTyped(owedToYou) }, debts: asTyped(youOwe) }),
    );
    setDone(true);
  }

  return (
    <section aria-labelledby="debts-zakat" className="border-t-2 border-ink pt-5">
      <h2 id="debts-zakat" className="font-serif text-h2 text-ink">
        {z.title}
      </h2>
      <p className="mt-1 text-base text-sage">
        {[
          owedToYou > 0 ? fmt(z.owedToYou, { amount: money(owedToYou) }) : "",
          youOwe > 0 ? fmt(z.youOwe, { amount: money(youOwe) }) : "",
        ]
          .filter(Boolean)
          .join(" ")}
      </p>
      {otherCurrency ? (
        <p className="mt-2 text-sm text-sage">{fmt(z.otherCurrency, { currency: otherCurrency })}</p>
      ) : done ? (
        <p className="mt-3 border-s-2 border-pine ps-4 text-base font-semibold text-pine" role="status">
          {z.added}{" "}
          <Link href={localePath(locale, "/guide")} className="underline decoration-pine/40 underline-offset-4 hover:decoration-pine">
            {z.see}
          </Link>
        </p>
      ) : (
        <button type="button" className="btn-ghost mt-4 px-5" onClick={use}>
          {z.use}
        </button>
      )}
    </section>
  );
}
