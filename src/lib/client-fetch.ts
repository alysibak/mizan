export type SendResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; status: number };

export const OFFLINE = "Could not reach Mizan. Check your connection and try again.";

/** The server's English messages in the account's language (set by AppText). */
let errorWords: { exact: Record<string, string>; tooMany: string } | null = null;

export function setErrorWords(words: typeof errorWords) {
  errorWords = words;
}

/** A message from the server, in the account's language when it has one for it. */
export function inAccountLanguage(message: string): string {
  if (!errorWords) return message;
  if (Object.hasOwn(errorWords.exact, message)) return errorWords.exact[message];
  const wait = /^Too many attempts(?: from this network)?\. Try again in (\d+) minutes?\.$/.exec(message);
  return wait ? errorWords.tooMany.replace("{minutes}", wait[1]) : message;
}

/**
 * JSON request from the browser that never throws. Network failures and error
 * responses both come back as `{ ok: false, error }` with a readable message,
 * so a form can always clear its busy state and show what went wrong.
 */
export async function sendJson<T = unknown>(
  url: string,
  method: "POST" | "PUT" | "PATCH" | "DELETE",
  body?: unknown,
  fallbackError = "Something went wrong. Please try again.",
): Promise<SendResult<T>> {
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    return { ok: false, error: inAccountLanguage(OFFLINE), status: 0 };
  }
  const data = (await res.json().catch(() => null)) as
    | (T & { error?: string })
    | null;
  if (!res.ok) {
    return { ok: false, error: inAccountLanguage(data?.error || fallbackError), status: res.status };
  }
  return { ok: true, data: data as T };
}
