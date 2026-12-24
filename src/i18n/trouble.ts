/** The few words of the pages shown in place of one that cannot be (see TroublePage). */
export interface TroubleWords {
  missing: string;
  missingBody: string;
  broken: string;
  brokenBody: string;
  offline: string;
  offlineBody: string;
  again: string;
  home: string;
  /** For someone signed in, in place of the home page. */
  account: string;
  guide: string;
  who: string;
  ask: string;
}

/**
 * English travels with every page, so that something can be said even when
 * nothing more can be fetched. The other languages are in trouble-words.ts,
 * so that no page carries them for nothing.
 */
export const TROUBLE_EN: TroubleWords = {
  missing: "Nothing on this page",
  missingBody: "The address may be mistyped, or the page has moved.",
  broken: "This page could not be shown",
  brokenBody: "Nothing you saved is lost. Try again, or come back in a few minutes.",
  offline: "You are offline",
  offlineBody: "This page needs the internet. Nothing you saved is lost, and pages you opened before may still open.",
  again: "Try again",
  home: "Home page",
  account: "My account",
  guide: "Find out if I have to pay",
  who: "Can I give zakat to…?",
  ask: "Ask a question",
};
