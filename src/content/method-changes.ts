/**
 * Every change to a ruling, a default or a rule of the sums, with its date
 * and who reviewed it, shown on /method/changes. Add an entry whenever one
 * changes, and raise METHOD_VERSION on /method for a change of substance.
 *
 * THANKS lists people who found a mistake that a scholar then confirmed,
 * by the name they chose (or "Someone in <city>" if they prefer). Add them
 * only with their permission.
 */

export interface MethodChange {
  /** YYYY-MM-DD the change went live. */
  date: string;
  version: string;
  what: string;
  why: string;
  /** Who reviewed it, once a scholar has. Null until then. */
  reviewedBy: string | null;
}

export const METHOD_CHANGES: MethodChange[] = [
  {
    date: "2026-12-24",
    version: "1.1.1",
    what: "A new account counts its year on the Umm al-Qura calendar, as My zakat and reminders on a phone do. An account made earlier keeps the calendar it has, and Settings offers both.",
    why: "The zakat day was picked on one calendar and then counted on another, so on about half of all days it had a different name in the account, and could come round a day apart.",
    reviewedBy: null,
  },
  {
    date: "2026-12-07",
    version: "1.1",
    what: "New guidance: mahr, wedding gold and jewellery; your first zakat as a new Muslim; income that goes up and down; students; and giving to family abroad.",
    why: "These are among the questions people ask most, and each now states the common view and where the schools differ.",
    reviewedBy: null,
  },
  {
    date: "2026-12-07",
    version: "1.1",
    what: "Money kept in another currency is counted like cash, at today's rate or the rate you type.",
    why: "Many people keep savings in the country they come from; it is part of their wealth.",
    reviewedBy: null,
  },
  {
    date: "2026-12-07",
    version: "1.0.1",
    what: "On the first two days of Shawwal, every page asks for Zakat al-Fitr before the Eid prayer, instead of counting down to next Ramadan.",
    why: "Zakat al-Fitr is due before the Eid prayer that morning, and where the moon is seen a day later, Eid is a day later.",
    reviewedBy: null,
  },
  {
    date: "2026-12-07",
    version: "1.0.1",
    what: "Pakistan: counting the banks' deduction as zakat paid is given as the view of many scholars, not as fact, and the government's figure is marked as changing each year.",
    why: "Scholars differ on whether the deduction counts, and the threshold is announced anew before each Ramadan.",
    reviewedBy: null,
  },
  {
    date: "2026-12-07",
    version: "1.0.1",
    what: "Malaysia: zakat on income is obligatory by fatwa in several states, such as Selangor, not in every state. Indonesia: 2.5% of income once it reaches the nisab, not of the part above it.",
    why: "The earlier wording overstated both.",
    reviewedBy: null,
  },
  {
    date: "2026-12-02",
    version: "1.0",
    what: "Rupees and taka: nisab by the tola weights announced there, 52.5 tola of silver (612.36 g) and 7.5 tola of gold (87.48 g).",
    why: "So the answer matches what people hear from their own mosque and from Pakistan's State Bank.",
    reviewedBy: null,
  },
  {
    date: "2026-12-02",
    version: "1.0",
    what: "Malaysia and Indonesia: zakat on income as the zakat authorities collect it, beside the view of the four schools.",
    why: "It is the practice there, set by fatwa.",
    reviewedBy: null,
  },
  {
    date: "2026-12-02",
    version: "1.0",
    what: "Canada, the United States and the United Kingdom: RRSPs, TFSAs, RESPs, 401(k)s, IRAs, workplace pensions and SIPPs each on their own line, with the views behind each way of counting.",
    why: "They are where much of a family's savings sit, and scholars count them differently.",
    reviewedBy: null,
  },
  {
    date: "2026-12-02",
    version: "1.0",
    what: "The strength of each hadith is not shown until a scholar has checked the gradings.",
    why: "Grading evidence is specialist work; an unchecked grade could mislead.",
    reviewedBy: null,
  },
];

export interface Thanks {
  name: string;
  /** What they found, in a few words. */
  found: string;
  date: string;
}

export const THANKS: Thanks[] = [];
