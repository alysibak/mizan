"use client";

import { Suspense, useState, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import { PROBLEM_KINDS, PROBLEM_NOTE_MAX, type ProblemKind } from "@/lib/problems";
import type { Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages/en";

const noSubscribe = () => () => {};

function askedKind(): ProblemKind | null {
  const asked = new URLSearchParams(window.location.search).get("kind");
  return (PROBLEM_KINDS as readonly string[]).includes(asked ?? "") ? (asked as ProblemKind) : null;
}

/** The form: what kind, what happened, and a way to reply only if they want one. */
export default function ReportProblem({ m, locale }: { m: Messages["common"]["report"]; locale: Locale }) {
  // "?kind=wrong" (from "Found a mistake?") opens with that kind chosen.
  const asked = useSyncExternalStore(noSubscribe, askedKind, () => null);
  const [chosen, setKind] = useState<ProblemKind | null>(null);
  const kind = chosen ?? asked;
  const [note, setNote] = useState("");
  const [contact, setContact] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "sent" | "error">("idle");

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!kind || note.trim().length < 3) return;
    setState("busy");
    const res = await fetch("/api/problems", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind, note, contact, page: fromPage(new URLSearchParams(window.location.search).get("from")), locale }),
    }).catch(() => null);
    setState(res?.ok ? "sent" : "error");
  }

  if (state === "sent") {
    return (
      <p role="status" className="border-s-2 border-pine py-1 ps-4 text-lg text-ink">
        {m.thanks}
      </p>
    );
  }

  return (
    <form onSubmit={send} className="space-y-5">
      <fieldset>
        <legend className="label">{m.kind}</legend>
        <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
          {PROBLEM_KINDS.map((k) => (
            <label
              key={k}
              className={
                "flex min-h-[56px] cursor-pointer items-center gap-3 rounded-tile border px-4 py-3 text-base font-medium text-ink transition-colors " +
                (kind === k ? "border-pine bg-pine/[0.06] shadow-[inset_0_0_0_1px_rgb(var(--c-pine))]" : "border-mist bg-surface hover:border-edge")
              }
            >
              <input
                type="radio"
                name="problem-kind"
                className="h-[1.125rem] w-[1.125rem] shrink-0 accent-[rgb(var(--c-pine))]"
                checked={kind === k}
                onChange={() => setKind(k)}
              />
              {m.kinds[k]}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label className="label mb-1.5" htmlFor="problem-note">
          {m.what}
        </label>
        <textarea
          id="problem-note"
          dir="auto"
          className="field min-h-[7rem] resize-y"
          maxLength={PROBLEM_NOTE_MAX}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <p className="mt-1 text-sm text-sage">{m.privacy}</p>
      </div>
      <Suspense fallback={null}>
        <FromLine label={m.where} />
      </Suspense>
      <div>
        <label className="label mb-1.5" htmlFor="problem-contact">
          {m.contact}
        </label>
        <input id="problem-contact" dir="auto" className="field" maxLength={120} value={contact} onChange={(e) => setContact(e.target.value)} />
      </div>
      {state === "error" ? (
        <p role="alert" className="text-base text-danger">
          {m.error}
        </p>
      ) : null}
      <button type="submit" className="btn-primary w-full py-3 text-base sm:w-auto" disabled={!kind || note.trim().length < 3 || state === "busy"}>
        {m.send}
      </button>
    </form>
  );
}

/** The page they came from, so the report says where it happened: a path on this site only. */
function fromPage(from: string | null): string {
  return from && from.startsWith("/") && !from.startsWith("//") ? from : "";
}

function FromLine({ label }: { label: string }) {
  const page = fromPage(useSearchParams().get("from"));
  return page ? (
    <p className="text-sm text-sage">
      {label}: <bdi className="font-semibold text-ink">{page}</bdi>
    </p>
  ) : null;
}
