// Whether a named scholar has reviewed Mizan's rulings. Set by whoever runs
// the site once a review has really happened; never assumed.
//
//   REVIEWED_BY  "Shaykh Name, Institution"
//   REVIEWED_ON  "2026-11-01"

export interface Review {
  by: string;
  on: string;
}

export function scholarReview(): Review | null {
  const by = process.env.REVIEWED_BY?.trim();
  const on = process.env.REVIEWED_ON?.trim();
  return by && on && /^\d{4}-\d{2}-\d{2}$/.test(on) ? { by, on } : null;
}

/**
 * Whether a named scholar has checked the strength Mizan gives each piece of
 * evidence ("Strong", "Sound", "Maybe", and "weak" or "sahih" on a hadith).
 * Until then the strength is not shown at all; the evidence and its source
 * are. A review of the rulings (above) is not a review of the gradings.
 *
 *   GRADES_REVIEWED_BY  "Shaykh Name, Institution"
 *   GRADES_REVIEWED_ON  "2027-01-10"
 */
export function gradesReview(): Review | null {
  const by = process.env.GRADES_REVIEWED_BY?.trim();
  const on = process.env.GRADES_REVIEWED_ON?.trim();
  return by && on && /^\d{4}-\d{2}-\d{2}$/.test(on) ? { by, on } : null;
}
