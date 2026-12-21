"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-fetch";
import EmailPanel, { type EmailState } from "@/components/EmailPanel";
import TwoFactorPanel from "@/components/TwoFactorPanel";
import { useAppText, withParts } from "@/components/AppText";

/** `hasPassword` false: an account made with Google, setting its first password. */
function ChangePassword({ hasPassword }: { hasPassword: boolean }) {
  const router = useRouter();
  const { t } = useAppText();
  const k = t.security.password;
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    const formEl = e.currentTarget;
    const form = new FormData(formEl);
    if (form.get("newPassword") !== form.get("confirmPassword")) {
      setError(k.mismatch);
      setBusy(false);
      return;
    }
    const res = await sendJson(
      "/api/account/password",
      "POST",
      {
        currentPassword: form.get("currentPassword") ?? "",
        newPassword: form.get("newPassword"),
      },
      k.couldNot,
    );
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    formEl.reset();
    setMessage(hasPassword ? k.changed : k.setDone);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <h3 className="font-serif text-base text-ink">{hasPassword ? k.change : k.set}</h3>
      {hasPassword ? null : <p className="text-sm text-sage">{k.googleOnly}</p>}
      <div className={"grid gap-3 " + (hasPassword ? "sm:grid-cols-3" : "sm:grid-cols-2")}>
        {hasPassword ? (
          <div>
            <label className="label mb-1.5" htmlFor="currentPassword">
              {k.current}
            </label>
            <input
              id="currentPassword"
              name="currentPassword"
              type="password"
              autoComplete="current-password"
              className="field"
              required
            />
          </div>
        ) : null}
        <div>
          <label className="label mb-1.5" htmlFor="newPassword">
            {k.new}
          </label>
          <input
            id="newPassword"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={72}
            className="field"
            required
          />
        </div>
        <div>
          <label className="label mb-1.5" htmlFor="confirmPassword">
            {k.confirm}
          </label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={72}
            className="field"
            required
          />
        </div>
      </div>
      {error && (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      )}
      {message && <p className="text-sm text-gain">{message}</p>}
      <button type="submit" className="btn-ghost" disabled={busy}>
        {busy ? t.common.saving : hasPassword ? k.change : k.setButton}
      </button>
    </form>
  );
}

function SignOutOthers() {
  const { t } = useAppText();
  const k = t.security.devices;
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    const res = await sendJson("/api/account/sessions", "DELETE", undefined, k.couldNot);
    setBusy(false);
    setMessage(res.ok ? k.done : res.error);
  }

  return (
    <div className="space-y-2">
      <h3 className="font-serif text-base text-ink">{k.title}</h3>
      <p className="text-sm text-sage">{k.body}</p>
      <button type="button" className="btn-ghost" disabled={busy} onClick={run}>
        {busy ? k.busy : k.button}
      </button>
      {message && <p className="text-sm text-sage">{message}</p>}
    </div>
  );
}

function DeleteAccount({ hasPassword }: { hasPassword: boolean }) {
  const router = useRouter();
  const { t } = useAppText();
  const k = t.security.remove;
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (form.get("confirm") !== "DELETE") {
      setError(k.mustType);
      return;
    }
    setBusy(true);
    setError(null);
    const res = await sendJson(
      "/api/account",
      "DELETE",
      { password: form.get("password") ?? "" },
      k.couldNot,
    );
    if (!res.ok) {
      setError(res.error);
      setBusy(false);
      return;
    }
    router.push("/");
    router.refresh();
  }

  if (!open) {
    return (
      <div className="space-y-2">
        <h3 className="font-serif text-base text-ink">{k.title}</h3>
        <p className="text-sm text-sage">{k.body}</p>
        <button type="button" className="btn-danger" onClick={() => setOpen(true)}>
          {k.open}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3 border border-danger/30 bg-danger/5 p-4">
      <h3 className="font-serif text-base text-danger">{k.title}</h3>
      <p className="text-sm text-sage">{k.warning}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {hasPassword ? (
          <div>
            <label className="label mb-1.5" htmlFor="deletePassword">
              {k.password}
            </label>
            <input
              id="deletePassword"
              name="password"
              type="password"
              autoComplete="current-password"
              className="field"
              required
            />
          </div>
        ) : null}
        <div>
          <label className="label mb-1.5" htmlFor="deleteConfirm">
            {k.typeIt}
          </label>
          <input
            id="deleteConfirm"
            name="confirm"
            autoComplete="off"
            autoCapitalize="characters"
            dir="ltr"
            className="field"
            required
          />
        </div>
      </div>
      {error && (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="btn-danger" disabled={busy}>
          {busy ? k.busy : k.button}
        </button>
        <button
          type="button"
          className="btn-ghost"
          disabled={busy}
          onClick={() => {
            setOpen(false);
            setError(null);
          }}
        >
          {k.keep}
        </button>
      </div>
    </form>
  );
}

function RecoveryCode({ hasCode, emailOn }: { hasCode: boolean; emailOn: boolean }) {
  const { t } = useAppText();
  const k = t.security.recovery;
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const form = new FormData(e.currentTarget);
    const res = await sendJson<{ code: string }>(
      "/api/account/recovery-code",
      "POST",
      { password: form.get("password") },
      k.couldNot,
    );
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setCode(res.data.code);
    setOpen(false);
  }

  return (
    <div className="space-y-2">
      <h3 className="font-serif text-base text-ink">{k.title}</h3>
      <p className="text-sm text-sage">
        {[emailOn ? k.withEmail : k.noEmail, k.keep, hasCode && !code ? k.haveOne : ""].filter(Boolean).join(" ")}
      </p>
      {code ? (
        <div className="space-y-2 border border-pine/30 bg-pine/5 p-4">
          <p className="text-sm text-ink">{k.saveNow}</p>
          <p className="select-all break-all font-mono text-lg tracking-wider text-ink" dir="ltr">
            {code}
          </p>
          <button
            type="button"
            className="btn-ghost"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(code);
                setCopied(true);
              } catch {
                /* select-all lets the user copy by hand */
              }
            }}
          >
            {copied ? k.copied : k.copy}
          </button>
        </div>
      ) : open ? (
        <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
          <div>
            <label className="label mb-1.5" htmlFor="recoveryPassword">
              {k.password}
            </label>
            <input
              id="recoveryPassword"
              name="password"
              type="password"
              autoComplete="current-password"
              className="field"
              required
            />
          </div>
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? k.making : k.make}
          </button>
          <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>
            {t.common.cancel}
          </button>
        </form>
      ) : (
        <button type="button" className="btn-ghost" onClick={() => setOpen(true)}>
          {hasCode ? k.makeNew : k.makeFirst}
        </button>
      )}
      {error && (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/** Password, sessions, and erasure — the account's own controls. */
export default function AccountPanel({
  email,
  hasRecoveryCode,
  recovered = false,
  claimed = false,
  twoFactor = false,
  twoFactorTurnedOff = false,
  mail = null,
  hasPassword = true,
}: {
  email: string;
  hasRecoveryCode: boolean;
  /** Just signed in with a recovery code, which is now used up. */
  recovered?: boolean;
  /**
   * Just signed in with Google to an account whose email had never been
   * confirmed: its old ways in were turned off.
   */
  claimed?: boolean;
  twoFactor?: boolean;
  /** The recovery code also turned two-step sign-in off. */
  twoFactorTurnedOff?: boolean;
  /** Set when this server sends email. */
  mail?: EmailState | null;
  /** False for an account made with Google that has not set a password. */
  hasPassword?: boolean;
}) {
  const { t } = useAppText();
  const k = t.security;
  // The address stays left to right inside a right-to-left sentence.
  const address = <bdi dir="ltr">{email}</bdi>;
  return (
    <section className="space-y-8">
      <p className="text-base text-sage">{withParts(hasPassword ? k.signedInAs : k.signedInGoogle, { email: address })}</p>
      {recovered && (
        <p className="border border-brass/40 bg-brass/5 px-4 py-3 text-sm text-ink" role="status">
          {twoFactorTurnedOff ? `${k.recovered} ${k.twoFactorOff}` : k.recovered}
        </p>
      )}
      {claimed && (
        <p className="border border-brass/40 bg-brass/5 px-4 py-3 text-sm text-ink" role="status">
          {k.claimed}
        </p>
      )}
      {mail ? <EmailPanel email={email} state={mail} /> : null}
      {/* With Google, Google is the way back in and keeps its own two-step sign-in. */}
      {hasPassword ? (
        <>
          <RecoveryCode hasCode={hasRecoveryCode} emailOn={Boolean(mail)} />
          <TwoFactorPanel enabled={twoFactor} />
        </>
      ) : null}
      <ChangePassword hasPassword={hasPassword} />
      <SignOutOthers />
      <DeleteAccount hasPassword={hasPassword} />
    </section>
  );
}
