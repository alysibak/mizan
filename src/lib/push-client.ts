/**
 * Reminders on this phone, from the browser's side: whether it can have
 * them, turning them on (the phone asks its owner once) and off. What was
 * asked for is kept on the phone as well, so a page can say it is on.
 * Browser only.
 */
import type { Locale } from "@/i18n/config";
import { readStoredValue, setStoredValue } from "./client-store";
import { isStandalone, thisDevice } from "./device";
import type { ZakatDay } from "./my-zakat";

export const REMINDERS_KEY = "mizan-reminders-v1";

export interface PhoneReminders {
  /** A week before Ramadan. */
  ramadan: boolean;
  /** On this Hijri day each year. */
  zakatDay: ZakatDay | null;
}

export const NO_REMINDERS: PhoneReminders = { ramadan: false, zakatDay: null };

export function parseReminders(raw: string | null): PhoneReminders {
  if (!raw) return NO_REMINDERS;
  try {
    const v = JSON.parse(raw) as Record<string, unknown>;
    const zd = v.zakatDay as Record<string, unknown> | null | undefined;
    const zakatDay =
      zd && Number.isInteger(zd.month) && Number.isInteger(zd.day)
        ? { month: zd.month as number, day: zd.day as number }
        : null;
    return { ramadan: v.ramadan === true, zakatDay };
  } catch {
    return NO_REMINDERS;
  }
}

/**
 * "ready": this browser can show reminders. "install-first": an iPhone or
 * iPad, which offers them only to Mizan opened from the home screen.
 * "none": a browser without them; a calendar reminder is the way there.
 */
export type PushSupport = "ready" | "install-first" | "none";

export function pushSupport(): PushSupport {
  if (typeof window === "undefined") return "none";
  if ("serviceWorker" in navigator && "PushManager" in window && "Notification" in window) return "ready";
  if (thisDevice().platform === "iphone" && !isStandalone()) return "install-first";
  return "none";
}

let keyRequest: Promise<string | null> | null = null;

/** The server's key, asked for once a visit; null when this site has no reminders set up. */
export function pushKey(): Promise<string | null> {
  keyRequest ??= fetch("/api/push")
    .then((res) => (res.ok ? res.json() : { key: null }))
    .then((data: { key?: unknown }) => (typeof data.key === "string" && data.key ? data.key : null))
    .catch(() => null);
  return keyRequest;
}

function keyBytes(key: string): Uint8Array<ArrayBuffer> {
  const raw = atob(key.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(key.length / 4) * 4, "="));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

function sameKey(sub: PushSubscription, key: Uint8Array): boolean {
  const current = sub.options?.applicationServerKey;
  if (!current) return true;
  const bytes = new Uint8Array(current);
  return bytes.length === key.length && bytes.every((b, i) => b === key[i]);
}

/** The service worker, once it is running; it is what shows a reminder. */
async function worker(): Promise<ServiceWorkerRegistration | null> {
  if (!(await navigator.serviceWorker.getRegistration())) {
    // Registered on every page in production; in development, never.
    if (process.env.NODE_ENV !== "production") return null;
    await navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => null);
  }
  return Promise.race([
    navigator.serviceWorker.ready,
    new Promise<null>((resolve) => setTimeout(() => resolve(null), 10_000)),
  ]);
}

/**
 * "blocked": the phone's owner said no, now or before; only the phone's
 * settings can change that. "dismissed": they closed the question unanswered.
 */
export type ReminderResult = "on" | "blocked" | "dismissed" | "unavailable" | "failed";

/** Turn on a reminder, keeping any other already on. */
export async function turnOnReminders(want: Partial<PhoneReminders>, locale: Locale): Promise<ReminderResult> {
  if (pushSupport() !== "ready") return "unavailable";
  // Asked straight from the tap, before anything else waits: some phones only
  // ask then.
  let permission = Notification.permission;
  if (permission === "default") permission = await Notification.requestPermission();
  if (permission === "denied") return "blocked";
  if (permission !== "granted") return "dismissed";
  const key = await pushKey();
  if (!key) return "unavailable";
  try {
    const registration = await worker();
    if (!registration) return "failed";
    const serverKey = keyBytes(key);
    let subscription = await registration.pushManager.getSubscription();
    if (subscription && !sameKey(subscription, serverKey)) {
      await subscription.unsubscribe();
      subscription = null;
    }
    subscription ??= await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: serverKey });
    const current = parseReminders(readStoredValue(REMINDERS_KEY));
    const next: PhoneReminders = {
      ramadan: want.ramadan ?? current.ramadan,
      zakatDay: want.zakatDay !== undefined ? want.zakatDay : current.zakatDay,
    };
    const res = await fetch("/api/push", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subscription: subscription.toJSON(),
        locale,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        ...next,
      }),
    });
    if (!res.ok) return "failed";
    setStoredValue(REMINDERS_KEY, JSON.stringify(next));
    return "on";
  } catch {
    return "failed";
  }
}

/** Stop every reminder to this phone. */
export async function turnOffReminders(): Promise<void> {
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    const subscription = await registration?.pushManager.getSubscription();
    if (subscription) {
      await fetch("/api/push", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint: subscription.endpoint }),
      }).catch(() => undefined);
      await subscription.unsubscribe().catch(() => false);
    }
  } finally {
    setStoredValue(REMINDERS_KEY, null);
  }
}
