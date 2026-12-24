"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { renderSVG } from "uqr";
import { OFFLINE, sendJson } from "@/lib/client-fetch";
import { fmt, localePath, type Locale } from "@/i18n/config";
import type { MyWords } from "@/components/public/my-words";
import { readStoredValue, setStoredValue } from "@/lib/client-store";
import { BACKUP_KEYS, backupFile, readBackup } from "@/lib/my-zakat";
import { MOVE_MINUTES, codeFromHash, codeInLink, makeCode, moveKeys, readCode, seal, showCode, unseal } from "@/lib/move";

type MoveWords = MyWords["move"];

/** The code as it is shown and typed: the text face, large, with figures that line up. */
const CODE = "text-[1.75rem] font-semibold leading-tight text-ink tabular-nums";
/** The field the code is typed into: capitals as it is typed, as the code is shown. */
const CODE_FIELD = "field text-lg font-semibold uppercase tabular-nums placeholder:normal-case placeholder:font-normal";
/** A quiet action beside a step's one button: words, underlined, as My zakat writes them. */
const QUIET =
  "inline-flex min-h-[44px] items-center text-start text-label font-semibold text-pine underline decoration-pine/40 decoration-1 underline-offset-[0.25em] hover:decoration-pine";

/** Whether this phone keeps anything a copy would replace. */
function keepsAnything(): boolean {
  return BACKUP_KEYS.some((k) => readStoredValue(k) !== null);
}

/**
 * Bring a copy from the old phone: collect it once with the code, open it
 * here, and put each kept thing back. Resolves to a message for the visitor.
 */
export async function bringFromOldPhone(code: string, w: MoveWords): Promise<{ ok: boolean; message: string }> {
  if (keepsAnything() && !window.confirm(w.replace)) {
    return { ok: false, message: w.unchanged };
  }
  try {
    return await collect(code, w);
  } catch {
    return { ok: false, message: w.cannotOpenHere };
  }
}

async function collect(code: string, w: MoveWords): Promise<{ ok: boolean; message: string }> {
  const { id, key } = await moveKeys(code);
  const res = await sendJson<{ sealed: string }>("/api/move/claim", "POST", { id }, w.errors[OFFLINE]);
  if (!res.ok) return { ok: false, message: res.error };
  const opened = await unseal(key, res.data.sealed);
  const data = opened ? readBackup(opened) : null;
  if (!data) return { ok: false, message: w.cannotOpen };
  for (const [key, value] of Object.entries(data)) setStoredValue(key, value);
  return { ok: true, message: w.done };
}

/**
 * "Move to a new phone": the old phone seals everything Mizan keeps and shows
 * a code and a picture to scan; the new phone types the code or scans it.
 * Works without an account, once, for half an hour.
 */
export default function MovePhone({ w, locale }: { w: MoveWords; locale: Locale }) {
  const [sent, setSent] = useState<{ code: string; qr: string; link: string } | null>(null);
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);

  // The Menu links here (/my#move); the page draws this only once it has read
  // the phone, after the browser has already looked for the spot.
  useEffect(() => {
    if (window.location.hash === "#move") document.getElementById("move")?.scrollIntoView({ block: "start" });
  }, []);

  async function send() {
    setBusy(true);
    setStatus(null);
    const code = makeCode();
    let res: Awaited<ReturnType<typeof sendJson>>;
    try {
      const { id, key } = await moveKeys(code);
      const sealed = await seal(key, backupFile(readStoredValue, new Date()));
      res = await sendJson("/api/move", "POST", { id, sealed }, w.couldNotMake);
    } catch {
      res = { ok: false, error: w.noSeal, status: 0 };
    }
    setBusy(false);
    if (!res.ok) {
      setStatus({ ok: false, message: res.error });
      return;
    }
    // The new phone opens My zakat in the language it was sent from.
    const link = `${window.location.origin}${localePath(locale, "/my")}${codeInLink(code)}`;
    const qr = renderSVG(link, { border: 1, ecc: "M", blackColor: "#14302a", whiteColor: "#ffffff" }).replace(
      "<svg",
      '<svg aria-hidden="true" focusable="false"',
    );
    setSent({ code, qr, link });
    setTyping(false);
  }

  async function receive(e: React.FormEvent) {
    e.preventDefault();
    const code = readCode(typed);
    if (!code) {
      setStatus({ ok: false, message: w.badCode });
      return;
    }
    setBusy(true);
    setStatus(null);
    const result = await bringFromOldPhone(code, w);
    setBusy(false);
    setStatus(result);
    if (result.ok) {
      setTyping(false);
      setTyped("");
    }
  }

  return (
    <section id="move" className="scroll-mt-24 space-y-4 border-t border-mist pt-6" aria-labelledby="move-title">
      <div>
        <h3 id="move-title" className="font-serif text-xl text-ink">
          {w.title}
        </h3>
        <p className="mt-1 text-base text-sage">{w.body}</p>
      </div>

      {/* The old phone: the picture to scan, and beside it the code to type,
          on the page, not in a box of their own. */}
      {sent ? (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6" role="status">
          <div className="shrink-0">
            <p className="text-label text-sage">{w.scan}</p>
            <div
              className="mt-2 h-36 w-36 rounded-[6px] border border-mist bg-white p-1 [&>svg]:h-full [&>svg]:w-full"
              role="img"
              aria-label={fmt(w.picture, { link: sent.link })}
              dangerouslySetInnerHTML={{ __html: sent.qr }}
            />
          </div>
          <div className="min-w-0">
            <p className="text-label text-sage">{w.orType}</p>
            <p className={"mt-1 " + CODE} dir="ltr" data-code>
              {showCode(sent.code)}
            </p>
            <p className="mt-1 text-sm text-sage">{fmt(w.once, { minutes: MOVE_MINUTES })}</p>
          </div>
        </div>
      ) : null}

      {/* The new phone: the code typed in. */}
      {typing ? (
        <form className="flex flex-wrap items-end gap-3" onSubmit={receive}>
          <div className="min-w-[min(12rem,100%)] flex-1">
            <label className="label mb-1.5" htmlFor="move-code">
              {w.codeLabel}
            </label>
            <input
              id="move-code"
              className={CODE_FIELD}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="K7P4-QX2M"
              maxLength={12}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              dir="ltr"
            />
          </div>
          <button type="submit" className="btn-primary px-6" disabled={busy}>
            {busy ? w.bringing : w.bring}
          </button>
        </form>
      ) : null}

      {status ? (
        <p className={"text-base font-medium " + (status.ok ? "text-pine" : "text-danger")} role={status.ok ? "status" : "alert"}>
          {status.message}
        </p>
      ) : null}

      {/* One button for the phone being left; the new phone's way in sits quietly beside it. */}
      <div className="flex flex-col items-start gap-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6">
        <button type="button" className="btn-ghost w-full text-base sm:w-auto sm:px-6" onClick={() => void send()} disabled={busy}>
          {sent ? w.newCode : w.move}
        </button>
        {typing ? null : (
          <button
            type="button"
            className={QUIET}
            onClick={() => {
              setTyping(true);
              setStatus(null);
            }}
          >
            {w.haveCode}
          </button>
        )}
      </div>
    </section>
  );
}

/** A sentence with the code set into it where "{code}" stands. */
function withCode(template: string, code: React.ReactNode): React.ReactNode {
  const [before, after = ""] = template.split("{code}");
  return (
    <>
      {before}
      {code}
      {after}
    </>
  );
}

/** The picture may be scanned with My zakat already open here: only the "#…" part changes then. */
function onHashChange(changed: () => void): () => void {
  window.addEventListener("hashchange", changed);
  return () => window.removeEventListener("hashchange", changed);
}

/**
 * Arriving from the old phone's picture (/my#move=CODE): one tap brings
 * everything over. `asked` asks for the code instead.
 */
export function MoveFromLink({ asked = false, w, locale }: { asked?: boolean; w: MoveWords; locale: Locale }) {
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [closed, setClosed] = useState(false);
  const link = useSyncExternalStore(onHashChange, () => codeFromHash(window.location.hash), () => null);
  // The page's own "bring it over" button asks for the form without a link.
  const raw = link ?? (asked && !closed ? "" : null);

  // What was said about one code is not about the next one scanned.
  useEffect(() => onHashChange(() => setStatus(null)), []);

  if (raw === null) {
    return status?.ok ? (
      <p className="mb-8 border-s-2 border-pine py-1 ps-4 text-base font-semibold text-pine" role="status">
        {status.message}
      </p>
    ) : null;
  }
  const fromLink = readCode(raw);

  function leave() {
    window.history.replaceState(null, "", localePath(locale, "/my"));
    setClosed(true);
  }

  async function bring(e?: React.FormEvent) {
    e?.preventDefault();
    const code = fromLink ?? readCode(typed);
    if (!code) {
      setStatus({ ok: false, message: w.badCode });
      return;
    }
    setBusy(true);
    setStatus(null);
    const result = await bringFromOldPhone(code, w);
    setBusy(false);
    setStatus(result);
    if (result.ok) leave();
  }

  return (
    // Arriving with a code: the one thing to do on this screen, set off by
    // the brass rule the site uses for a note, not boxed.
    <section className="mb-10 border-s-2 border-brass ps-5" aria-labelledby="move-link-title">
      <h2 id="move-link-title" className="font-serif text-h2 text-ink">
        {w.fromOld}
      </h2>
      {fromLink ? (
        <>
          <p className="mt-2 text-base text-sage">
            {withCode(
              w.fromLink,
              <span className="font-semibold text-ink tabular-nums" dir="ltr">
                {showCode(fromLink)}
              </span>,
            )}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
            <button type="button" className="btn-primary px-6" onClick={() => void bring()} disabled={busy}>
              {busy ? w.bringing : w.bring}
            </button>
            <button type="button" className={QUIET} onClick={leave} disabled={busy}>
              {w.notNow}
            </button>
          </div>
        </>
      ) : (
        <form className="mt-2" onSubmit={bring}>
          <p className="text-base text-sage">{w.howTo}</p>
          <div className="mt-4 flex flex-wrap items-end gap-3">
            <div className="min-w-[min(12rem,100%)] flex-1">
              <label className="label mb-1.5" htmlFor="move-link-code">
                {w.codeLabel}
              </label>
              <input
                id="move-link-code"
                className={CODE_FIELD}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                placeholder="K7P4-QX2M"
                maxLength={12}
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                dir="ltr"
              />
            </div>
            <button type="submit" className="btn-primary px-6" disabled={busy}>
              {busy ? w.bringing : w.bring}
            </button>
          </div>
          <button type="button" className={QUIET + " mt-2"} onClick={leave} disabled={busy}>
            {w.notNow}
          </button>
        </form>
      )}
      {status && !status.ok ? (
        <p className="mt-3 text-base font-medium text-danger" role="alert">
          {status.message}
        </p>
      ) : null}
    </section>
  );
}
