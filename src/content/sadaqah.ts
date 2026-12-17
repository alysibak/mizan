/**
 * Charity that costs no money, each from the Quran or a hadith, with how
 * strong its source is. The words, in every language, are in
 * `messages.sadaqahPage.deeds`. Like the rest of the evidence, the gradings
 * want a scholar's review before they are relied on.
 */
import type { Strength } from "@/content/evidence";

export const DEED_KEYS = [
  "smile",
  "word",
  "road",
  "help",
  "peace",
  "steps",
  "dhikr",
  "duha",
  "plant",
  "water",
  "guide",
  "family",
  "food",
  "harm",
  "date",
  "respite",
  "teach",
  "animal",
] as const;

export type DeedKey = (typeof DEED_KEYS)[number];

export interface Deed {
  key: DeedKey;
  strength: Strength;
}

const STRENGTHS: Record<DeedKey, Strength> = {
  smile: "hasan",
  word: "agreed",
  road: "agreed",
  help: "agreed",
  peace: "agreed",
  steps: "agreed",
  dhikr: "sahih",
  duha: "sahih",
  plant: "agreed",
  water: "hasan",
  guide: "hasan",
  family: "agreed",
  food: "agreed",
  harm: "agreed",
  date: "agreed",
  respite: "quran",
  teach: "sahih",
  animal: "agreed",
};

export const DEEDS: Deed[] = DEED_KEYS.map((key) => ({ key, strength: STRENGTHS[key] }));

/** A source without the grade at its end ("; graded hasan"), until a scholar has checked it. */
export function withoutGrade(ref: string): string {
  return ref.replace(/;\s*graded [^;]+$/, "");
}

/** The same deed for everyone on a given day, a different one the next. */
export function deedOfTheDay(day: Date): Deed {
  const index = Math.floor(Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) / 86_400_000);
  return DEEDS[((index % DEEDS.length) + DEEDS.length) % DEEDS.length];
}
