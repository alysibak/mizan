/**
 * Worked examples: situations a person might bring, what Mizan answers, and
 * why. Each answer was worked out by hand and is checked against the code by
 * worked-examples.test.ts, so a change to any rule shows up as a failing
 * example. The same list is written out for a scholar to review with
 * `npm run examples:doc` (docs/WORKED-EXAMPLES.md).
 *
 * Prices are kept simple so the sums can be followed by hand: gold at 100 a
 * gram and silver at 1 a gram, in whatever currency the example uses. So the
 * silver nisab is 595 (612.36 in rupees and taka, by the tola), and the gold
 * nisab 8,500 (8,748 by the tola).
 */
import { computeDraft, emptyDraft, type CalcDraft } from "@/lib/calculator";
import { cropZakat, herdZakat, type Herd, type Watering } from "@/lib/farm";
import { familyZakat } from "@/lib/family";
import { zakatAlFitr } from "@/lib/fitr";
import { hawlDueDate } from "@/lib/hijri";
import { missedZakat } from "@/lib/missed";

export const EXAMPLE_GOLD_PRICE = 100;
export const EXAMPLE_SILVER_PRICE = 1;

export interface WorkedExample {
  id: string;
  group: string;
  /** The situation, as the person would put it. */
  situation: string;
  /** Mizan's answer, in words. */
  answer: string;
  /** The rule it rests on, and where scholars differ. */
  why: string;
  /** Works out the answer with Mizan's own code; compared with `expected`. */
  run: () => number | string;
  expected: number | string;
}

/** A calculator draft with the example prices and the given figures. */
function draft(currency: string, edit: (d: CalcDraft) => void): CalcDraft {
  const d = emptyDraft(currency, ".");
  d.goldPrice = String(EXAMPLE_GOLD_PRICE);
  d.silverPrice = String(EXAMPLE_SILVER_PRICE);
  edit(d);
  return d;
}

/** The zakat due for a draft, rounded to the cent (0 when not due). */
function zakatOf(d: CalcDraft): number {
  const { result } = computeDraft(d);
  return Math.round(result.zakatDue * 100) / 100;
}

function herd(kind: Herd, count: number): string {
  const due = herdZakat(kind, count);
  return due.length ? due.map((d) => `${d.count} ${d.given}`).join(" + ") : "nothing";
}

function crop(kg: number, watering: Watering): number {
  return cropZakat(kg, watering).kg;
}

export const WORKED_EXAMPLES: WorkedExample[] = [
  // Nisab and the rate
  {
    id: "cash-above",
    group: "Nisab and the rate",
    situation: "I have 10,000 in cash and the bank, held for a year.",
    answer: "Zakat is 250.",
    why: "Above the silver nisab (595), so one fortieth (2.5%) is due.",
    run: () => zakatOf(draft("USD", (d) => (d.amounts.cash = "10000"))),
    expected: 250,
  },
  {
    id: "cash-below",
    group: "Nisab and the rate",
    situation: "I have 500 in savings.",
    answer: "No zakat is due.",
    why: "500 is below the silver nisab of 595.",
    run: () => zakatOf(draft("USD", (d) => (d.amounts.cash = "500"))),
    expected: 0,
  },
  {
    id: "cash-at-nisab",
    group: "Nisab and the rate",
    situation: "I have exactly 595.",
    answer: "Zakat is 14.88 (14.875 exactly).",
    why: "Wealth that reaches the nisab is zakatable; reaching it is enough, it need not exceed it.",
    run: () => zakatOf(draft("USD", (d) => (d.amounts.cash = "595"))),
    expected: 14.88,
  },
  {
    id: "gold-standard-below",
    group: "Nisab and the rate",
    situation: "I have 5,000 and follow the gold nisab.",
    answer: "No zakat is due.",
    why: "The gold nisab is 85 g of gold, 8,500 here. Many scholars prefer silver for money; the reader chooses.",
    run: () =>
      zakatOf(
        draft("USD", (d) => {
          d.amounts.cash = "5000";
          d.standard = "gold";
        }),
      ),
    expected: 0,
  },
  {
    id: "gold-standard-above",
    group: "Nisab and the rate",
    situation: "I have 10,000 and follow the gold nisab.",
    answer: "Zakat is 250.",
    why: "Above the gold nisab of 8,500.",
    run: () =>
      zakatOf(
        draft("USD", (d) => {
          d.amounts.cash = "10000";
          d.standard = "gold";
        }),
      ),
    expected: 250,
  },
  {
    id: "solar-year",
    group: "Nisab and the rate",
    situation: "I pay on the same Gregorian date each year, and have 10,000.",
    answer: "Zakat is 257.68.",
    why: "A solar year is about 11 days longer than the lunar year, so the rate is raised to about 2.577% (2.5% × 365.25 / 354.367).",
    run: () =>
      zakatOf(
        draft("USD", (d) => {
          d.amounts.cash = "10000";
          d.basis = "solar";
        }),
      ),
    expected: 257.68,
  },

  // Debts
  {
    id: "debts-taken-off",
    group: "Debts",
    situation: "I have 10,000 and owe 2,000 that is due now.",
    answer: "Zakat is 200.",
    why: "Debts due now are taken off first (8,000 left). Scholars differ on long-term debts such as a mortgage; Mizan takes off only what is due now.",
    run: () =>
      zakatOf(
        draft("USD", (d) => {
          d.amounts.cash = "10000";
          d.debts = "2000";
        }),
      ),
    expected: 200,
  },
  {
    id: "debts-below",
    group: "Debts",
    situation: "I have 1,000 and owe 600 that is due now.",
    answer: "No zakat is due.",
    why: "400 is left, below the nisab of 595.",
    run: () =>
      zakatOf(
        draft("USD", (d) => {
          d.amounts.cash = "1000";
          d.debts = "600";
        }),
      ),
    expected: 0,
  },
  {
    id: "debts-exceed",
    group: "Debts",
    situation: "I have 1,000 and owe 5,000.",
    answer: "No zakat is due.",
    why: "Nothing is left after the debt.",
    run: () =>
      zakatOf(
        draft("USD", (d) => {
          d.amounts.cash = "1000";
          d.debts = "5000";
        }),
      ),
    expected: 0,
  },

  // Gold and silver
  {
    id: "gold-by-weight",
    group: "Gold and silver",
    situation: "I keep 100 g of 24-karat gold as savings.",
    answer: "Zakat is 250.",
    why: "Valued at today's price (100 × 100 = 10,000), above the nisab.",
    run: () =>
      zakatOf(
        draft("USD", (d) => {
          d.byWeight.gold = true;
          d.grams.gold = "100";
          d.purity.gold = "24k";
        }),
      ),
    expected: 250,
  },
  {
    id: "gold-22k",
    group: "Gold and silver",
    situation: "I keep 85 g of 22-karat gold.",
    answer: "Zakat is 194.79.",
    why: "Only the pure gold is valued: 85 g × 22/24 × 100 = 7,791.67. That is below the gold nisab (8,500) but above the silver nisab, which Mizan uses unless the reader chooses gold.",
    run: () =>
      zakatOf(
        draft("USD", (d) => {
          d.byWeight.gold = true;
          d.grams.gold = "85";
          d.purity.gold = "22k";
        }),
      ),
    expected: 194.79,
  },
  {
    id: "silver-by-weight",
    group: "Gold and silver",
    situation: "I keep 600 g of pure silver.",
    answer: "Zakat is 15.",
    why: "600 g is above 595 g of silver.",
    run: () =>
      zakatOf(
        draft("USD", (d) => {
          d.byWeight.silver = true;
          d.grams.silver = "600";
        }),
      ),
    expected: 15,
  },

  // Jewellery
  {
    id: "jewellery-not-counted",
    group: "Jewellery worn",
    situation: "I wear gold jewellery worth 5,000 and have no other savings.",
    answer: "No zakat is due, on the Maliki, Shafi'i and Hanbali view.",
    why: "Most of the schools do not count jewellery worn in the ordinary way. This is Mizan's default.",
    run: () => zakatOf(draft("USD", (d) => (d.amounts.jewellery = "5000"))),
    expected: 0,
  },
  {
    id: "jewellery-counted",
    group: "Jewellery worn",
    situation: "The same jewellery, and I follow the Hanafi school.",
    answer: "Zakat is 125.",
    why: "The Hanafi school counts gold and silver jewellery, worn or not.",
    run: () =>
      zakatOf(
        draft("USD", (d) => {
          d.amounts.jewellery = "5000";
          d.jewelleryCounted = true;
        }),
      ),
    expected: 125,
  },
  {
    id: "jewellery-and-cash",
    group: "Jewellery worn",
    situation: "1,000 in savings and jewellery worth 5,000, not counted.",
    answer: "Zakat is 25.",
    why: "Only the savings count, and they reach the nisab on their own.",
    run: () =>
      zakatOf(
        draft("USD", (d) => {
          d.amounts.cash = "1000";
          d.amounts.jewellery = "5000";
        }),
      ),
    expected: 25,
  },

  // Shares, crypto, business
  {
    id: "shares-longterm-default",
    group: "Shares, crypto and business",
    situation: "I hold 10,000 of shares for the long term.",
    answer: "Zakat is 62.50.",
    why: "Many count only the company's zakatable assets behind each share; Mizan's default estimate is 25% (2,500). The reader can set their own share.",
    run: () => zakatOf(draft("USD", (d) => (d.amounts.longterm = "10000"))),
    expected: 62.5,
  },
  {
    id: "shares-longterm-full",
    group: "Shares, crypto and business",
    situation: "The same shares, counted in full as some scholars hold.",
    answer: "Zakat is 250.",
    why: "With the share set to 100%.",
    run: () =>
      zakatOf(
        draft("USD", (d) => {
          d.amounts.longterm = "10000";
          d.portions.longterm = "100";
        }),
      ),
    expected: 250,
  },
  {
    id: "shares-trading",
    group: "Shares, crypto and business",
    situation: "I trade shares worth 10,000.",
    answer: "Zakat is 250.",
    why: "Shares bought to sell are trade goods, counted at their full market value.",
    run: () => zakatOf(draft("USD", (d) => (d.amounts.trading = "10000"))),
    expected: 250,
  },
  {
    id: "crypto",
    group: "Shares, crypto and business",
    situation: "I hold cryptocurrency worth 4,000.",
    answer: "Zakat is 100.",
    why: "Counted at today's market value, like money.",
    run: () => zakatOf(draft("USD", (d) => (d.amounts.crypto = "4000"))),
    expected: 100,
  },
  {
    id: "business",
    group: "Shares, crypto and business",
    situation: "My shop has stock worth 8,000 at sale price, and customers owe it 2,000.",
    answer: "Zakat is 250.",
    why: "Stock for sale is valued at what it would sell for, and money owed that is expected back is counted.",
    run: () =>
      zakatOf(
        draft("USD", (d) => {
          d.amounts.business = "8000";
          d.amounts.receivables = "2000";
        }),
      ),
    expected: 250,
  },
  {
    id: "pension-default",
    group: "Shares, crypto and business",
    situation: "I have a pension worth 10,000 that I could withdraw.",
    answer: "Zakat is 62.50.",
    why: "Treatment differs widely; Mizan's default counts 25% (2,500), and the reader sets their own.",
    run: () => zakatOf(draft("USD", (d) => (d.amounts.pension = "10000"))),
    expected: 62.5,
  },

  // The tola
  {
    id: "tola-below",
    group: "Nisab by the tola (rupees and taka)",
    situation: "In Pakistan, I have Rs 600 at these example prices.",
    answer: "No zakat is due.",
    why: "In Pakistan, India and Bangladesh nisab is 52.5 tola of silver (612.36 g), as mosques and the State Bank announce it. 600 is below 612.36, though it would be above 595 g.",
    run: () => zakatOf(draft("PKR", (d) => (d.amounts.cash = "600"))),
    expected: 0,
  },
  {
    id: "tola-above",
    group: "Nisab by the tola (rupees and taka)",
    situation: "In Pakistan, I have Rs 1,000.",
    answer: "Zakat is Rs 25.",
    why: "Above the 52.5-tola nisab of 612.36.",
    run: () => zakatOf(draft("PKR", (d) => (d.amounts.cash = "1000"))),
    expected: 25,
  },
  {
    id: "tola-gold-weight",
    group: "Nisab by the tola (rupees and taka)",
    situation: "In India, I keep 10 tola of 24-karat gold.",
    answer: "Zakat is ₹291.59 (291.595 exactly).",
    why: "Weights are typed in tola there: 10 tola is 116.638 g, worth 11,663.80, above the nisab.",
    run: () =>
      zakatOf(
        draft("INR", (d) => {
          d.byWeight.gold = true;
          d.grams.gold = "10";
          d.purity.gold = "24k";
        }),
      ),
    expected: 291.59,
  },

  // Registered accounts
  {
    id: "rrsp-accessible",
    group: "Retirement and savings accounts",
    situation: "In Canada, I have an RRSP worth 100,000.",
    answer: "Zakat is 1,750.",
    why: "A common view counts what you would have after the withdrawal tax; Mizan's default takes 30% off (70,000 counted).",
    run: () => zakatOf(draft("CAD", (d) => (d.accounts = { rrsp: { balance: "100000" } }))),
    expected: 1750,
  },
  {
    id: "rrsp-full",
    group: "Retirement and savings accounts",
    situation: "The same RRSP, counting the whole balance.",
    answer: "Zakat is 2,500.",
    why: "Some scholars count the whole balance.",
    run: () =>
      zakatOf(draft("CAD", (d) => (d.accounts = { rrsp: { balance: "100000", method: "full" } }))),
    expected: 2500,
  },
  {
    id: "rrsp-locked",
    group: "Retirement and savings accounts",
    situation: "The same RRSP, counting nothing until it is withdrawn.",
    answer: "No zakat is due on it.",
    why: "Some scholars count nothing until the money can be drawn.",
    run: () =>
      zakatOf(draft("CAD", (d) => (d.accounts = { rrsp: { balance: "100000", method: "locked" } }))),
    expected: 0,
  },
  {
    id: "tfsa",
    group: "Retirement and savings accounts",
    situation: "In Canada, I have a TFSA worth 20,000.",
    answer: "Zakat is 500.",
    why: "It can be emptied tax-free at any time, so it counts like savings.",
    run: () => zakatOf(draft("CAD", (d) => (d.accounts = { tfsa: { balance: "20000" } }))),
    expected: 500,
  },
  {
    id: "resp",
    group: "Retirement and savings accounts",
    situation: "In Canada, an RESP worth 30,000, of which I paid in 10,000.",
    answer: "Zakat is 250.",
    why: "What you put in can come back to you; the grants and growth are for the child.",
    run: () =>
      zakatOf(draft("CAD", (d) => (d.accounts = { resp: { balance: "30000", contributions: "10000" } }))),
    expected: 250,
  },
  {
    id: "401k",
    group: "Retirement and savings accounts",
    situation: "In the US, a 401(k) worth 100,000, and I am under 59½.",
    answer: "Zakat is 1,700.",
    why: "The accessible value: the balance less the 10% penalty and income tax, 32% by default (68,000 counted).",
    run: () => zakatOf(draft("USD", (d) => (d.accounts = { k401: { balance: "100000" } }))),
    expected: 1700,
  },
  {
    id: "roth",
    group: "Retirement and savings accounts",
    situation: "In the US, a Roth IRA worth 50,000, of which I paid in 30,000.",
    answer: "Zakat is 1,200.",
    why: "What you paid in can be taken out freely (30,000); the earnings are counted after the 10% early-withdrawal penalty (18,000).",
    run: () =>
      zakatOf(draft("USD", (d) => (d.accounts = { roth: { balance: "50000", contributions: "30000" } }))),
    expected: 1200,
  },
  {
    id: "uk-workplace",
    group: "Retirement and savings accounts",
    situation: "In the UK, a workplace pension worth 50,000, and I am 40.",
    answer: "No zakat is due on it, by Mizan's default.",
    why: "Most pensions cannot be drawn before 55 (57 from 2028), and many scholars say nothing is due until then. The National Zakat Foundation instead counts the fund's zakatable share (next example).",
    run: () => zakatOf(draft("GBP", (d) => (d.accounts = { workplace: { balance: "50000" } }))),
    expected: 0,
  },
  {
    id: "uk-sipp-fund",
    group: "Retirement and savings accounts",
    situation: "In the UK, a SIPP worth 50,000, 20% in cash, counted by how the fund is invested.",
    answer: "Zakat is 500.",
    why: "The cash in full (10,000) and the shares at the 25% share used for long-term shares (10,000).",
    run: () =>
      zakatOf(draft("GBP", (d) => (d.accounts = { sipp: { balance: "50000", method: "fund", cash: "20" } }))),
    expected: 500,
  },

  // Livestock and crops
  {
    id: "sheep",
    group: "Animals and crops",
    situation: "Grazing sheep or goats: 39, 40, 121, 201 and 400.",
    answer: "Nothing; 1 sheep; 2; 3; 4.",
    why: "The letter of Abu Bakr: one from 40 to 120, two to 200, three to 399, then one in each hundred.",
    run: () => [39, 40, 121, 201, 400].map((n) => herd("sheep", n)).join("; "),
    expected: "nothing; 1 sheep; 2 sheep; 3 sheep; 4 sheep",
  },
  {
    id: "cattle",
    group: "Animals and crops",
    situation: "Grazing cattle: 29, 30, 40, 60 and 70.",
    answer: "Nothing; a tabi'; a musinnah; two tabi'; a musinnah and a tabi'.",
    why: "The hadith of Mu'adh: a tabi' (in its second year) for each 30, a musinnah (in its third) for each 40.",
    run: () => [29, 30, 40, 60, 70].map((n) => herd("cattle", n)).join("; "),
    expected: "nothing; 1 tabi; 1 musinnah; 2 tabi; 1 musinnah + 1 tabi",
  },
  {
    id: "camels",
    group: "Animals and crops",
    situation: "Grazing camels: 4, 5, 25, 36, 46, 61, 76, 91 and 121.",
    answer: "Nothing; a sheep; bint makhad; bint labun; hiqqah; jadha'ah; two bint labun; two hiqqah; three bint labun.",
    why: "The letter of Abu Bakr, as the majority read it past 120: a bint labun for each 40 and a hiqqah for each 50.",
    run: () => [4, 5, 25, 36, 46, 61, 76, 91, 121].map((n) => herd("camels", n)).join("; "),
    expected:
      "nothing; 1 sheep; 1 bintMakhad; 1 bintLabun; 1 hiqqah; 1 jadhaah; 2 bintLabun; 2 hiqqah; 3 bintLabun",
  },
  {
    id: "crops",
    group: "Animals and crops",
    situation: "Harvests of 652 kg and 653 kg watered by rain, 1,000 kg irrigated, and 1,000 kg half and half.",
    answer: "Nothing; 65.3 kg; 50 kg; 75 kg.",
    why: "Five awsuq, about 653 kg, is the nisab. A tenth where rain waters the land, half a tenth where it is watered at a cost, three quarters of a tenth for both.",
    run: () =>
      [crop(652, "rain"), crop(653, "rain"), crop(1000, "irrigated"), crop(1000, "both")].join("; "),
    expected: "0; 65.3; 50; 75",
  },

  // Family, missed years, Zakat al-Fitr, the zakat day
  {
    id: "family-each-alone",
    group: "Family, missed years and Zakat al-Fitr",
    situation: "My wife and I each have 400 in our own names.",
    answer: "Neither of us owes zakat.",
    why: "Each person is weighed against the nisab on their own; adding the two (800) would wrongly make it due.",
    run: () => {
      const r = familyZakat(
        [
          { cash: 400, goldGrams: 0, goldPurity: 1, debts: 0 },
          { cash: 400, goldGrams: 0, goldPurity: 1, debts: 0 },
        ],
        EXAMPLE_GOLD_PRICE,
        595,
      );
      return `${r.people.filter((p) => p.due).length} owe; pooling misleads: ${r.poolingMisleads}`;
    },
    expected: "0 owe; pooling misleads: true",
  },
  {
    id: "missed-years",
    group: "Family, missed years and Zakat al-Fitr",
    situation: "I never paid in three years when I had 10,000, 20,000 and 30,000, and want to catch up over a year.",
    answer: "1,500 in all, or 125 a month.",
    why: "Each year's zakat is still owed: 250 + 500 + 750.",
    run: () => {
      const r = missedZakat([10000, 20000, 30000], 12);
      return `${r.total} total, ${r.perMonth} a month`;
    },
    expected: "1500 total, 125 a month",
  },
  {
    id: "fitr",
    group: "Family, missed years and Zakat al-Fitr",
    situation: "A household of five, where the mosque announced 15 a person.",
    answer: "Zakat al-Fitr is 75, given before the Eid prayer.",
    why: "Given for each person one provides for.",
    run: () => zakatAlFitr(5, 15).total,
    expected: 75,
  },
  {
    id: "zakat-day",
    group: "Family, missed years and Zakat al-Fitr",
    situation: "My zakat year began on 1 Ramadan 1447 (18 February 2026).",
    answer: "Zakat is next due on 1 Ramadan 1448, expected 8 February 2027.",
    why: "One Islamic (lunar) year, by the Umm al-Qura calendar; the moon where you live may move it by a day.",
    run: () => hawlDueDate("2026-02-18", "umalqura").toISOString().slice(0, 10),
    expected: "2027-02-08",
  },
];
