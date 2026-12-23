"use client";

import { useState } from "react";
import Link from "next/link";
import { MoneyInput } from "@/components/MoneyInput";
import { parseAmount } from "@/lib/calculator";
import { readStoredValue, setStoredValue } from "@/lib/client-store";
import { formatMoney } from "@/lib/money";
import { PLEDGE_HOLD_DAYS, showPledgeCode } from "@/lib/neighbours";
import { PLEDGES_KEY, keepPledge, parsePledges, writePledges } from "@/lib/neighbours-phone";
import EasyCheck from "@/components/EasyCheck";
import { IconChevron } from "@/components/icons";
import type { Messages } from "@/i18n/messages/en";

/**
 * "I'll give this": how much, and, only if they want, a name and a way to
 * hear it arrived. Then the code and how to pay the mosque. The promise is
 * kept on this phone so the code can be found again.
 */
export default function PledgeBox({
  needId,
  title,
  partner,
  currency,
  room,
  zakat,
  easy,
}: {
  needId: string;
  title: string;
  partner: string;
  currency: string;
  room: number;
  zakat: boolean;
  /** "Was this easy?", asked once a promise is made. */
  easy?: Messages["common"]["easy"];
}) {
  const [amount, setAmount] = useState("");
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ code: string; amount: number; howToGive: string; contact: string } | null>(null);
  const money = (n: number) => formatMoney(n, currency);
  const value = parseAmount(amount, ".");

  async function promise(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!(value > 0)) {
      setError("Enter how much you will give.");
      return;
    }
    setBusy(true);
    const res = await fetch("/api/neighbours/pledges", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ needId, amount: value, name, contact }),
    }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as { code?: string; error?: string } | null;
    if (!res?.ok || !data?.code) {
      setBusy(false);
      setError(data?.error ?? "That did not go through. Please try again.");
      return;
    }
    // How to pay comes from the pledge itself, so it is the mosque's latest.
    const look = await fetch(`/api/neighbours/pledges/${data.code}`).catch(() => null);
    const info = (await look?.json().catch(() => null)) as { partner?: { howToGive?: string; contact?: string } } | null;
    setStoredValue(
      PLEDGES_KEY,
      writePledges(
        keepPledge(parsePledges(readStoredValue(PLEDGES_KEY)), {
          code: data.code,
          needId,
          title,
          partner,
          amount: value,
          currency,
          zakat,
          day: new Date().toISOString().slice(0, 10),
          noted: false,
        }),
      ),
    );
    setDone({ code: data.code, amount: value, howToGive: info?.partner?.howToGive ?? "", contact: info?.partner?.contact ?? "" });
    setBusy(false);
  }

  if (done) {
    return (
      <section aria-labelledby="pay-now" className="border-t-2 border-pine pt-6" role="status">
        <h2 id="pay-now" className="font-serif text-h2 text-ink">
          Thank you. Now pay {partner}.
        </h2>
        <p className="mt-3 text-base text-ink">
          Give {money(done.amount)} to {partner}, and put this code on it so they know it is for this need:
        </p>
        {/* The code as figures are set: large, tabular, not a typewriter face. */}
        <p
          data-pledge-code
          className="mt-4 text-[2rem] font-semibold leading-tight text-ink tabular-nums"
          dir="ltr"
          aria-label={`Your code: ${done.code.split("").join(" ")}`}
        >
          {showPledgeCode(done.code)}
        </p>
        <dl className="mt-6 space-y-4 border-t border-mist pt-5">
          {done.howToGive ? (
            <div>
              <dt className="text-label font-semibold text-sage">How to pay {partner}</dt>
              <dd className="mt-1 whitespace-pre-line text-base text-ink">{done.howToGive}</dd>
            </div>
          ) : null}
          {done.contact ? (
            <div>
              <dt className="text-label font-semibold text-sage">Questions</dt>
              <dd className="mt-1 text-base text-ink">{done.contact}</dd>
            </div>
          ) : null}
        </dl>
        <p className="mt-5 text-base text-sage">
          Please pay within {PLEDGE_HOLD_DAYS} days, or your place goes to someone else. The code is kept on this
          phone.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/neighbours/mine" className="btn-primary px-6">
            See what I promised
          </Link>
          {/* A copy in WhatsApp, the app they already keep, so the code is not lost. */}
          <a
            className="btn-ghost"
            target="_blank"
            rel="noopener noreferrer"
            href={`https://wa.me/?text=${encodeURIComponent(
              [
                `Mizan: I promised ${money(done.amount)} to ${partner} for “${title}”.`,
                `My code: ${showPledgeCode(done.code)}`,
                done.howToGive ? `How to pay: ${done.howToGive}` : "",
                `Pay within ${PLEDGE_HOLD_DAYS} days.`,
              ]
                .filter(Boolean)
                .join("\n"),
            )}`}
          >
            Send it to my WhatsApp
          </a>
        </div>
        {easy ? (
          <div className="mt-8">
            <EasyCheck page="neighbours" locale="en" m={easy} />
          </div>
        ) : null}
      </section>
    );
  }

  const quick = [room, room >= 40 ? Math.round(room / 2) : 0, room >= 100 ? Math.min(50, room) : 0].filter(
    (n, i, all) => n > 0 && all.indexOf(n) === i,
  );

  return (
    <form onSubmit={promise} aria-labelledby="give-this" className="border-t border-mist pt-6">
      <h2 id="give-this" className="font-serif text-h2 text-ink">
        I’ll give to this
      </h2>
      <p className="mt-2 text-base text-sage nums">Still needed: {money(room)}</p>
      {/* Amounts to tap, as the guide offers them: equal tiles, the one chosen marked. */}
      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3" role="group" aria-label="Quick amounts">
        {quick.map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={value === n}
            className={"tile min-h-[56px] justify-center px-4 py-3 pe-9 nums " + (value === n ? "tile-on" : "")}
            onClick={() => setAmount(String(n))}
          >
            {n === room ? `All of it, ${money(n)}` : money(n)}
          </button>
        ))}
      </div>
      <div className="mt-5 max-w-xs">
        <MoneyInput id="pledge-amount" label="How much will you give?" currency={currency} value={amount} onChange={setAmount} intl="en-CA" />
      </div>
      <details className="group mt-4">
        <summary className="inline-flex min-h-[44px] cursor-pointer list-none items-center gap-2 text-label font-semibold text-pine hover:text-ink [&::-webkit-details-marker]:hidden">
          Add your name or a way to reach you (optional)
          <IconChevron className="h-4 w-4 shrink-0 transition-transform duration-200 group-open:rotate-180" />
        </summary>
        <div className="mt-2 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label mb-1.5" htmlFor="pledge-name">
              Your name, for the mosque only
            </label>
            <input id="pledge-name" className="field" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="label mb-1.5" htmlFor="pledge-contact">
              Email, to hear when it arrives
            </label>
            <input
              id="pledge-contact"
              className="field"
              type="email"
              inputMode="email"
              value={contact}
              maxLength={80}
              onChange={(e) => setContact(e.target.value)}
            />
          </div>
        </div>
        <p className="mt-2 text-sm text-sage">Only {partner} sees these, and they are deleted a few weeks after.</p>
      </details>
      {error ? (
        <p role="alert" className="mt-4 text-base text-danger">
          {error}
        </p>
      ) : null}
      <button type="submit" className="btn-primary mt-6 w-full sm:w-auto sm:px-6" disabled={busy}>
        {busy ? "Saving…" : "I’ll give this"}
      </button>
    </form>
  );
}
