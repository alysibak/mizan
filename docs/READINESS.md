# Is Mizan ready?

Status on 24 December 2026. Update it as each item changes.

Mizan is ready when all five of these hold. Until then, any launch is a quiet
one to a few mosques, for feedback.

| | Test | Status |
|---|---|---|
| 1 | **Correct.** The worked examples (`docs/WORKED-EXAMPLES.md`) are signed off by a qualified scholar. | Written and checked against the code (41 examples). **Waiting for a scholar.** |
| 2 | **Clear.** Ten real people (an elder, a student, a shopkeeper, an Urdu and a Bengali reader…) each finish the guide without help and can say what they owe and when. | **Not started.** Script ready: `docs/USABILITY-TESTS.md`. |
| 3 | **Consistent.** One way to say what you have, one answer page, one zakat day. | **Nearly.** One "What do you have?" and one zakat day since 21 December; My zakat is still long. See "Flow" below. |
| 4 | **Trusted.** A scholar's name on the method (`REVIEWED_BY`), and native speakers have checked each language that is promoted. | **Not started.** |
| 5 | **Stable.** A week with no errors from real phones, and a backup and restore tried by hand. | Tests pass (754 unit, 308 end-to-end, including every page in all eight languages and the whole Ramadan season). A page that breaks on a phone reports itself to `/admin/feedback`; a quiet week has not been watched for yet. |

## What has been checked

- The engine: nisab (595 g / 85 g, and 52.5 / 7.5 tola for rupees and taka),
  the lunar and solar rates, debts, jewellery by school, shares, pensions,
  registered accounts, crops and the livestock tables, family, missed years,
  Zakat al-Fitr and the zakat day. All in the worked examples.
- The tola weights are used everywhere a nisab is worked out (guide,
  calculator, ledger, nisab pages, settings, family and shop).
- Every journey on a phone and on desktop, in English, Urdu and Malay: no
  console errors and no sideways scrolling on 56 screens.

## Corrected on 7 December

- Pakistan: the government's figure is now marked as changing each year, and
  counting the bank's deduction as zakat paid is given as the view of many
  scholars, not as fact.
- Malaysia: income zakat is obligatory by fatwa in several states (such as
  Selangor), not by "state fatwa" everywhere.
- Indonesia and the evidence: 2.5% of income *once it reaches* the nisab (not
  of the part above it), and no longer "the law of the land".

## For the scholar to look at closely

- UK workplace pensions count nothing until they can be drawn, by default;
  the National Zakat Foundation counts the fund's zakatable share instead.
- Long-term shares and pensions default to 25%.
- Pakistan's bank deduction counted as zakat paid.
- Zakat is rounded to the nearest cent; rounding up would always favour the
  recipient (example 24 is 291.595, shown as 291.59).
- Sources for Canadian and US accounts include commercial blogs
  (lifemoney.ca, HalalWallet); scholarly sources would be stronger.
- The hadith strength grades stay hidden until `GRADES_REVIEWED_BY` is set.

## Ramadan dry run (7 December)

The site was walked with its clock set to dates from two weeks before
Ramadan 1448 to after Eid. Countdowns, the day of Ramadan and the Zakat
al-Fitr prompts read correctly in English and Urdu. One fix: on Eid morning
the pages had already moved to next Ramadan's countdown, just when Zakat
al-Fitr has to be given before the prayer. Now, on 1–2 Shawwal, every page
says "Eid Mubarak", asks for Zakat al-Fitr now if not yet given, and links
to it, in all eight languages.

## Added on 7 December (awaiting a scholar's review)

- Guides: mahr and wedding gold, a first zakat as a new Muslim, irregular
  income, students, and family abroad.
- Money kept in another currency, counted like cash.
- Listed on /method/changes as Method 1.1. Anyone can report a mistake from
  /method and is credited if a scholar confirms it.

## Changed on 24 December (awaiting a scholar's review)

- A new account counts its year on the Umm al-Qura calendar, as My zakat and
  every other page do; it used the tabular one, so the same day had two names.
  Listed on /method/changes as Method 1.1.1.

## Reaching people

`docs/OUTREACH.md` has ready-to-send messages and plans for classes (with
`docs/ZAKAT-EXERCISES.md`), workplace sessions, the Friday before Ramadan,
and translation sprints with students (the way to pass test 4 for each
language).

## Usability sessions

`docs/USABILITY-TESTS.md` has who to ask, the seven tasks, what to write
down, and the bar to pass (8 of 10 finish without help).

## Flow, still to do

1. ~~One "What do you have?"~~ Done 21 December: the guide, account setup
   and What I own show the same 11 tiles, with the same pictures, names and
   order, from one list (`src/lib/have-kinds.ts`). Setup and What I own pick
   one: "Something else" opens the rarer kinds, a shop is added as goods for
   sale, and crops, family, bank interest and missed years link to their
   own pages, since the account keeps no line for them.
2. One answer page: the guide's answer now does My zakat's jobs itself
   (noting what is given, the zakat day, the reminder), keeping them in the
   same place, so someone new need not visit My zakat. My zakat itself is
   still 4.8 screens on a phone.
3. ~~One zakat day~~ Done 21 December: account setup asks it with the
   guide's answer's tiles (Today, or 1 Ramadan and when it next comes, and
   the day kept in My zakat), any other day under "Or another day". My
   zakat chooses its day with the same tiles (Today, then 1 Ramadan, and
   the day kept before when changing it).
4. ~~The calculator~~ Done 21 December: the currency is said once,
   "Amounts in … · Change", as in the guide, not asked as a step of its
   own. On a phone (390×844, today's prices loaded) the page is 5.2 screens,
   down from 6.1: tighter cards, printing left to wider screens, and "Keep
   this" waiting until there is something to keep. Nothing asked or counted
   was taken out.
