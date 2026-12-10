import type { Locale } from "../config";
import en, { type AppMessages } from "./en";
import ar from "./ar";
import ur from "./ur";
import bn from "./bn";
import id from "./id";
import ms from "./ms";
import tr from "./tr";
import fr from "./fr";

export type { AppMessages };

const ALL: Record<Locale, AppMessages> = { en, ar, ur, bn, id, ms, tr, fr };

/** The account's words in one language (server side; client components use useAppText). */
export function appMessagesFor(locale: Locale): AppMessages {
  return ALL[locale];
}
