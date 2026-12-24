/**
 * On Arabic pages serif display type is scaled by 1.3, because Markazi draws
 * its letters small (see globals.css). Latin words in that type keep their
 * size: the scale passes over anything marked `nums`, so a serif line that
 * is always English (the name Mizan, the admin pages' headings) carries it.
 *
 * Not `.in-english`, though the scale passes over it too: that marks a part
 * of the account not translated yet (the tests count it), and it sets the
 * element itself in the Latin sans.
 */
const ARABIC_SCRIPT = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

/** For words the owner typed, in any script: a kept year's name, a note. */
export function latinKeepsSize(text: string): string {
  return ARABIC_SCRIPT.test(text) ? "" : "nums";
}
