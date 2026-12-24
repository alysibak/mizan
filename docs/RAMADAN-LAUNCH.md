# Ramadan 1448: the launch plan

One page. Updated 23 December 2026. You decide and reach people; Claude builds
and fixes. The detail lives in `docs/READINESS.md`, `docs/OUTREACH.md`,
`docs/USABILITY-TESTS.md`, `docs/WORKED-EXAMPLES.md` and `HANDOFF.md`.

## Dates

Umm al-Qura, as the app counts. The moon can move them a day, so every message
says "expected".

| Date | What |
|---|---|
| Fri 15 Jan | Decide: go wide, or stay quiet |
| Mon 18 Jan | Launch day |
| Fri 29 Jan | Freeze: fixes only after this |
| Fri 5 Feb | Zakat Jumu'ah, the Friday before Ramadan |
| Mon 8 Feb | 1 Ramadan, expected |
| Sat 27 Feb | The last ten nights begin at sunset |
| Tue 9 Mar | Eid al-Fitr, expected (or Wed 10) |

## Go wide on 15 January only if

- a scholar has signed off `docs/WORKED-EXAMPLES.md` (then set `REVIEWED_BY`
  and `REVIEWED_ON`), and
- 8 of the 10 testers finished the guide alone (`docs/USABILITY-TESTS.md`).

If not, stay quiet: a few mosques you know, for feedback. Decide again on
29 January.

## Targets

First guesses. Look at two weeks of counts on 15 January and change them once.

- **2,000 people reach their answer** between 1 Ramadan and Eid, and 6 in 10
  who open the guide get there (`/admin/feedback`, "How far people got").
- **Every language you promote is checked by two native speakers.** Urdu,
  Arabic and Bengali before 1 Ramadan.
- **10 mosques share Mizan by Eid**, 3 before 1 Ramadan: the poster, a link,
  or a Friday mention.

Never count anyone's amounts, or anything that could show who they are.

## Your weeks

- **23 Dec–3 Jan.**
  - Send the scholar `docs/WORKED-EXAMPLES.md`, the list to look at closely
    in `docs/READINESS.md`, and `/method/changes`.
  - Ask for an answer by 10 January, and keep a second scholar ready.
  - Find two native speakers per language, and the ten testers.
  - Settle the final web address, and turn on the settings in the checklist
    below.
- **4–15 Jan.**
  - Tests with the ten testers, 9–15 January.
  - Translators: Urdu, Arabic and Bengali first.
  - Start a contact list: mosques, student associations, workplaces.
- **18–29 Jan.**
  - Launch day: tick the checklist, then send the kits in `docs/OUTREACH.md`.
  - Print `/poster` in the checked languages.
  - Book clinics for 6–7 February.
  - Ask people to tap "Remind me" on the Ramadan countdown by 31 January.
- **1 Feb–Eid.** Fifteen minutes a day on `/admin/feedback`.
  - Zakat Jumu'ah on 5 February (`/mosque-kit`).
  - Share `/ramadan` before 27 February.
  - Zakat al-Fitr through the mosques by Friday 5 March.

## Claude's weeks

- **Now–8 Jan.** Finish the new look. A page goes live only when every test
  passes in all eight languages, light and dark.
- **9–29 Jan.**
  - Fix whatever stopped testers.
  - Apply the scholar's corrections: the sums, the examples, `/method/changes`.
  - Before the freeze, walk through Ramadan with the clock set
    (`e2e/season.spec.ts`), and check that 50 people on one Wi-Fi can all
    sign up.
- **After the freeze.** Fixes only, the same day. The week's numbers every
  Monday.

## Launch-day checklist

Tick every box on 18 January, then again on 29 January and 4 February.

- [ ] The site is on its final address, and `APP_URL` and `PRODUCTION_URL`
      match it.
- [ ] Google sign-in works on a phone and on a computer. The redirect is
      `{APP_URL}/api/auth/google/callback`, and the consent screen is
      published.
- [ ] `ADMIN_EMAIL` is confirmed. `/admin/feedback` opens and shows a test
      report.
- [ ] Phone reminders are on (`node scripts/vapid-keys.cjs`, both keys and
      `CRON_SECRET`), and a test reminder arrives. Never change the keys after
      this.
- [ ] `/privacy` and `/terms` show `OPERATOR_NAME` and `CONTACT_EMAIL`.
- [ ] All tests pass on master, `/api/health` shows the newest commit, and the
      "Live site" check has been green for a week.
- [ ] A backup is taken, and a restore has been tried.
- [ ] `REVIEWED_BY` is set only if the scholar really signed.
- [ ] Posters and messages use only checked languages.
- [ ] On your own phone, in English and in Urdu or Arabic, go Start → the
      answer → "Remind me next year". Nothing slides sideways.

## If something goes wrong

- **The scholar is late:** ask for examples 1–15, 22–24, 40 and 41 first. Claim
  no review until it is signed.
- **The site is down:** in Vercel, open Deployments, then ⋯ on the last good
  one, then Promote. Pages people have already opened keep working offline.
- **A translation is wrong:** fix it within a day. A wrong fiqh word goes to
  the translator and the scholar.
- **Too few people:** if fewer than 500 have finished by 19 February:
  - five more mosques for a Friday mention
  - a clinic each weekend
  - today's nisab page (`/nisab/pkr`) shared in WhatsApp groups

## After Eid

By 15 March:
1. Write down the numbers.
2. Ask five clinic visitors the questions at the end of
   `docs/USABILITY-TESTS.md`.
3. Thank every translator and tester.
4. Plan the next build from what stopped people.
