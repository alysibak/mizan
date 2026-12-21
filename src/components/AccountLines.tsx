"use client";

import { MoneyInput } from "@/components/MoneyInput";
import {
  ACCOUNT_VIEWS,
  METHOD_TEXT,
  accountsFor,
  methodOf,
  type AccountDraft,
  type AccountKey,
} from "@/lib/accounts";
import type { CalcDraft } from "@/lib/calculator";

/** A percentage typed beside its label, in the calculator's small style. */
function Percent({
  id,
  label,
  placeholder,
  value,
  onChange,
}: {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex items-center gap-2 text-xs text-sage">
      <label htmlFor={id}>{label}</label>
      <div className="relative w-20">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          className="field min-h-0 py-1 pe-6 text-sm nums"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <span className="pointer-events-none absolute inset-y-0 end-2 flex items-center">%</span>
      </div>
    </div>
  );
}

/**
 * RRSP, TFSA and RESP; 401(k), IRA and Roth; workplace pensions and SIPPs:
 * each on its own line where the currency has them, counted the way the
 * reader chooses, with the views behind each choice. In English for now.
 */
export default function AccountLines({
  draft,
  onChange,
  title,
  note,
  intl,
}: {
  draft: CalcDraft;
  onChange: (key: AccountKey, patch: AccountDraft) => void;
  title: string;
  note: string;
  intl?: string;
}) {
  const kinds = accountsFor(draft.currency);
  if (!kinds.length) return null;
  const about = ACCOUNT_VIEWS[kinds[0].currency];
  return (
    <section aria-labelledby="calc-accounts" className="mt-2 border-t border-mist pt-4">
      <h3 id="calc-accounts" className="text-sm font-medium text-ink">
        {title}
      </h3>
      <p className="mt-0.5 text-xs leading-relaxed text-sage">{note}</p>
      <div className="mt-2 divide-y divide-mist">
        {kinds.map((kind) => {
          const typed = draft.accounts?.[kind.key];
          const method = methodOf(kind, typed);
          const id = `calc-account-${kind.key}`;
          const costs = method === "accessible" || (method === "contributions" && kind.key === "roth");
          return (
            <div key={kind.key} className="space-y-2 py-4">
              <MoneyInput
                id={id}
                label={kind.label}
                currency={draft.currency}
                value={typed?.balance ?? ""}
                onChange={(v) => onChange(kind.key, { balance: v })}
                intl={intl}
                decimal={draft.decimal}
              />
              <p className="text-xs leading-relaxed text-sage">{kind.hint}</p>
              {typed?.balance ? (
                <div className="space-y-2">
                  {kind.methods.length > 1 ? (
                    <div className="flex flex-wrap items-center gap-2 text-xs text-sage">
                      <label htmlFor={`${id}-method`}>Count it as</label>
                      <select
                        id={`${id}-method`}
                        className="field min-h-0 w-auto max-w-full py-1 text-sm"
                        value={method}
                        onChange={(e) => onChange(kind.key, { method: e.target.value as AccountDraft["method"] })}
                      >
                        {kind.methods.map((mt) => (
                          <option key={mt} value={mt}>
                            {METHOD_TEXT[mt]}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : null}
                  {method === "contributions" ? (
                    <MoneyInput
                      id={`${id}-paid-in`}
                      label="What you put in yourself"
                      currency={draft.currency}
                      value={typed.contributions ?? ""}
                      onChange={(v) => onChange(kind.key, { contributions: v })}
                      intl={intl}
                      decimal={draft.decimal}
                    />
                  ) : null}
                  {costs ? (
                    <>
                      <Percent
                        id={`${id}-cost`}
                        label={kind.key === "roth" && method === "contributions" ? "Lost on taking the earnings out today" : "Lost on taking it out today"}
                        placeholder={String(kind.defaultCost ?? 0)}
                        value={typed.cost ?? ""}
                        onChange={(v) => onChange(kind.key, { cost: v })}
                      />
                      {kind.costHint ? <p className="text-xs leading-relaxed text-sage">{kind.costHint}</p> : null}
                    </>
                  ) : null}
                  {method === "fund" ? (
                    <>
                      <Percent
                        id={`${id}-cash`}
                        label="Share of the fund in cash and bonds"
                        placeholder="0"
                        value={typed.cash ?? ""}
                        onChange={(v) => onChange(kind.key, { cash: v })}
                      />
                      <p className="text-xs leading-relaxed text-sage">
                        Your provider’s fund factsheet gives the mix. The rest is counted at the share you set for
                        long-term shares.
                      </p>
                    </>
                  ) : null}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
      <details className="mt-1 border border-mist bg-paper/60">
        <summary className="flex min-h-[44px] cursor-pointer list-none items-center px-3 py-2 text-sm font-medium text-pine [&::-webkit-details-marker]:hidden">
          Where scholars differ, and sources
        </summary>
        <div className="space-y-2 border-t border-mist px-3 pb-3 pt-2 text-sm leading-relaxed text-sage">
          {about.views.map((v) => (
            <p key={v}>{v}</p>
          ))}
          <p className="text-xs">Sources: {about.sources.join("; ")}.</p>
          <p className="text-xs">No scholar has reviewed these lines yet. Ask one you trust about your own account.</p>
        </div>
      </details>
    </section>
  );
}
