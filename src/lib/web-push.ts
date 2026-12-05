import "server-only";
import { appendFile } from "fs/promises";
import { siteUrl } from "./site";
import type { PushMessage } from "./push";
import { encryptPush, vapidAuthorization, type VapidKeys } from "./web-push-crypto";

// Optional reminders that pop up on a phone. Off unless the deployment has
// VAPID keys (`node scripts/vapid-keys.cjs` makes a pair):
//
//   VAPID_PUBLIC_KEY + VAPID_PRIVATE_KEY   sign and send through each
//                                          browser's push service
//   VAPID_SUBJECT                          optional contact, a mailto: or
//                                          https: address (default: the site)
//   PUSH_OUTBOX_FILE                       append each reminder to a local
//                                          file instead (development and
//                                          tests; nothing leaves the machine)
//
// A reminder carries a title, a line and a link, in the phone's language:
// never an amount.

export function vapidKeys(): VapidKeys | null {
  const publicKey = process.env.VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  if (!publicKey || !privateKey) return null;
  const subject = process.env.VAPID_SUBJECT?.trim() || siteUrl().origin;
  return { publicKey, privateKey, subject };
}

export function pushEnabled(): boolean {
  return vapidKeys() !== null;
}

export interface PushTarget {
  endpoint: string;
  p256dh: string;
  auth: string;
}

/** "gone": the phone turned reminders off or the browser dropped them, so the row can go. */
export type PushResult = "sent" | "gone" | "failed";

/** A day: a phone that is off for longer gets the next reminder instead. */
const TTL_SECONDS = 24 * 60 * 60;

export async function sendPush(target: PushTarget, message: PushMessage): Promise<PushResult> {
  const keys = vapidKeys();
  if (!keys) return "failed";
  const outbox = process.env.PUSH_OUTBOX_FILE?.trim();
  if (outbox) {
    await appendFile(outbox, JSON.stringify({ endpoint: target.endpoint, ...message }) + "\n");
    return "sent";
  }
  try {
    const res = await fetch(target.endpoint, {
      method: "POST",
      headers: {
        Authorization: vapidAuthorization(target.endpoint, keys),
        "Content-Encoding": "aes128gcm",
        "Content-Type": "application/octet-stream",
        TTL: String(TTL_SECONDS),
        Urgency: "normal",
        Topic: message.tag,
      },
      body: new Uint8Array(encryptPush(target, Buffer.from(JSON.stringify(message)))),
      signal: AbortSignal.timeout(10_000),
    });
    if (res.status === 404 || res.status === 410) return "gone";
    return res.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}
