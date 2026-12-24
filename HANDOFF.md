# Handoff notes

State of the work, for whoever continues it.

## Verify everything

```bash
npm ci
npm run lint && npm run typecheck && npm test   # 793 unit tests
npm run build && npm run test:e2e               # Playwright: phone + desktop + axe
```

CI (`.github/workflows/ci.yml`) runs all of that on pushes to `master` and on
pull requests, plus a runtime dependency audit, a fresh migration, a
schema-drift check, and a Docker build that must boot and pass `/api/health`.

## Done

- Next 16.4.6 and Zod 4: no advisories in any dependency, runtime or dev
  (`npm audit`, December 2026). CI fails runtime dependencies at moderate and
  dev tooling only at critical, in a job of its own: from 17 to 21 December a
  moderate advisory (semver, under sharp) stopped the old single job before
  its tests, so the audit no longer shares a job with them. Next 16.4.3 and older now refuse to build at
  all because of a published advisory. If `npm update` or `npm audit fix`
  stops with "Cannot read properties of null (reading 'edgesOut')" (an npm 10
  bug on this tree, met with vitest), `npx npm@11 install -D <pkg>@<range>`
  works; then `npm ci` with the usual npm to check the lockfile.
- Zod 4 fills in a `.default()` even for a field left out of `.partial()`. An
  edit route therefore uses a schema without defaults (`liabilityPatchSchema`),
  or a debt would be marked deductible again on every edit. `assetSchema
  .partial()` is safe only because its one default sits inside a preprocess. A
  check of 182 inputs against the Zod 3 schemas found no other change, apart
  from Zod's own wording for malformed requests.
- The Docker image runs Node 26 (current LTS); CI and `.nvmrc` stay on 22.
  Node 26's npm 11 skips packages' install scripts until they are approved
  (`allowScripts`). In the image only esbuild and unrs-resolver have one, and
  neither the build nor the server needs it; a new dependency that does (a
  native module, say) must be approved with `npm install-scripts approve`.
- Google sign-in to an account whose email was never confirmed takes the
  account over and turns off its password, recovery code, sessions, emailed
  links and calendar link (`existingAccountStep` in `src/lib/google.ts`).
  With two-step sign-in on, the code decides and nothing changes.
- Links made before 2 December left the old password working, and have no date
  (`users.google_linked_at`, migration 0020). The next Google sign-in to one
  that has a password takes it over the same way, once (`linkedAccountStep`).
- Neighbours is off unless `NEIGHBOURS` is set (the made-up demo used to be
  the default); off hides the mosque desk at `/partner` too. Keep it off until
  a pilot with partner mosques has a lawyer and a scholar involved.
- Money shows cents as two digits whatever the browser's currency data
  (`formatMoney`). Newer Unicode data, in Chrome and Node since late 2025,
  gives the rupee no decimals, which printed 419,896.80 as "419,896.8".
- End-to-end tests that choose a currency straight after loading a page wait
  for React first (`untilInteractive` in `e2e/helpers.ts`): chosen before
  then, on a slow machine, the choice can be lost.
- Hadith grades ("Strong", "Sound", "Maybe", "weak", "graded hasan") are
  hidden until `GRADES_REVIEWED_BY` and `GRADES_REVIEWED_ON` are set; every
  citation and its source still shows.
- Nisab in rupees and taka is 52.5 tola of silver and 7.5 tola of gold
  (612.36 g and 87.48 g). Every nisab figure goes through `nisabGrams()` in
  `src/lib/nisab.ts`; the strings that name the weights take `{grams}`.
- Local practice: the Malay and Indonesian salary answers lead with zakat on
  income; the nisab pages for PKR, INR, BDT, MYR, IDR, CAD, USD and GBP carry
  a note from `src/content/local-rules.ts`, in the reader's language where it
  is written and English elsewhere; the Give page says where the law has a say.
- Registered accounts (RRSP, TFSA, RESP; 401(k), IRA, Roth; workplace pensions
  and SIPPs) have their own calculator lines for CAD, USD and GBP
  (`src/lib/accounts.ts`, `src/components/AccountLines.tsx`), kept in the
  draft's `accounts`. The general pension line stays for other pensions. Their
  words are in every language (`messages.calc.accounts`); each account keeps
  its own name (French puts REER, CELI and REEE first), and the English names
  must match the code's, which a test checks. Arabic and Urdu wrap 401(k) and
  403(b) in bidi isolates (`k401`, `b403` at the top of `ar.ts` and `ur.ts`),
  or right to left they show as "(k)401". The translated names go into the
  ledger at setup and into My zakat.
- `/independence` (no ads, no data sold, no money from charities) and
  `/donate` read in every language (`IndependenceView`, `DonateView`;
  `messages.independencePage`, `messages.donatePage`), with `/[locale]/`
  twins read at request time. Signed in, the English path draws them inside
  the app in the account's language (`AboutFrame` takes a function of the
  language for that). The method page is versioned (Method 1.0, with what
  changed) and names its reviewers once they exist; `/donate` and its footer
  link appear only with `DONATE_URL` (the end-to-end server sets one).
- `/mosque-kit`: the kit at a glance, a clinic in three steps, five minutes of
  notes for the imam and a guide for volunteers. "Print this" prints one part
  alone (`PrintPart`; the `data-part` rules in `globals.css`), "Print the whole
  kit" prints all three, each on its own page. The slide (`KitSlide`) sizes
  everything as a share of its own width (container units), so the same
  slide serves the thumbnail, paper and `/mosque-kit/slide`, its full-screen
  page for a projector.
- `/phone`, in every language: putting Mizan on the home screen, for people
  who have never done it. Chrome's own install button where it offers one;
  otherwise the steps for the browser in hand. `detectBrowser` in
  `src/lib/device.ts` names it (Safari or Chrome on an iPhone; Chrome,
  Samsung Internet, Edge or Firefox on Android; a computer), says whether
  the page opened inside another app, and whether Safari keeps Share behind
  ••• (Safari 26 on) or in its bar. `BROWSER_SCRIPT`, inline in `PhoneView`
  before the steps, marks `<html>` with `data-phone-*` attributes, and
  classes keyed on them show that browser's steps from the first paint, with
  no jump; the row of browser names (`aria-pressed`) changes the attribute.
  Arriving from another page of the site, `PhoneInstall` marks it before its
  first paint instead. `PhoneGuides` draws every guide on the server; Safari,
  Chrome (both phones), Samsung Internet and Edge have a picture per step
  (`PhonePictures.tsx`): a real screenshot of the home page in that language
  (`public/phone/home-<lang>.webp`, made by `scripts/phone-screenshots.mjs`:
  rerun it after the home page changes) under the browser's bars, menus and
  dialogs drawn in HTML, with the menus' words as text from
  `messages.phone.labels`, Mizan's real icon, the address the visitor's own
  browser shows (`location.host`), no browser logos, and a red ring round
  the thing to tap. Arabic pictures are laid out right to left, as an Arabic
  phone is; Urdu and Bengali ones keep English words, as their phones mostly
  are, so they stay left to right (the page around them still runs right to
  left in Urdu). Firefox and computers get the steps in words. Linked from
  the home page, the guide's answer, the Menu, the footer and the install
  hint; hidden once Mizan already opens from the home screen.

  Where each browser's steps came from (December 2026). The help pages
  themselves could not be opened, so the wording comes from search results
  for them and from news sites; none of it was tried on a real phone.
  - Safari, iOS 26 (compact layout, the default): ••• (bottom right) > Share >
    Add to Home Screen > Add. With the Bottom or Top tab layout, and before
    iOS 26, Share sits in the bar. iOS 27 reportedly swaps ••• for a page menu
    (≡) at the left of the address, with Share near its top: not confirmed
    by Apple, so the pictures show iOS 26 and a note covers the rest.
    support.apple.com/guide/iphone/bookmark-a-website-iph42ab2f3a7/ios,
    support.apple.com/guide/iphone/change-the-layout-ipha9ffea1a3/ios,
    9to5mac.com/2025/09/15/iphone-ios-26-safari-new-compact-design/,
    macrumors.com/guide/ios-26-safari-features/,
    cultofmac.com/news/safari-features-ios-27.
  - Chrome, iPhone: Share (right end of the address bar) > Add to Home
    Screen > Add. support.google.com/chrome/answer/15085120 and
    support.google.com/chrome/answer/9658361 (iOS tabs).
  - Chrome, Android: ⋮ > "Install and create shortcut" > Install. Renamed
    from "Add to home screen" in Chrome 150 (July 2026), rolled out unevenly,
    so the step names both. support.google.com/chrome/answer/9658361 and
    /15085120 (Android tabs),
    nokiapoweruser.com/chrome-150-android-menu-redesign-back-button-site-controls/,
    squaredtech.co/chrome-150-for-android-gets-a-new-dedicated-back-button.
  - Samsung Internet: ☰ (bottom right) > Add page to > Home screen > Add. On
    newer Galaxy phones (One UI 8) the app may be called Samsung Browser.
    samsung.com/us/support/answer/ANS10002367,
    sammyfans.com/2026/03/06/samsung-simplifies-its-internet-browser-name-on-new-galaxy-phones/.
  - Edge, Android: ••• (bottom; some versions ≡) > Add to phone > Install
    (or Add). "Add to phone" replaced "Add to Home screen" around Edge 129;
    not confirmed on support.microsoft.com.
    learn.microsoft.com/en-us/answers/questions/2396070/edge-on-android-add-to-phone,
    mspoweruser.com/edge-on-android-will-soon-let-you-install-a-pwa-or-create-shortcuts-for-supported-sites/.
  - Firefox, Android: ⋮ > Add to Home screen (installable sites may say
    Install) > Add. The label after Firefox 141's menu redesign is not
    confirmed. support.mozilla.org/en-US/kb/add-web-page-shortcuts-your-home-screen,
    support.mozilla.org/en-US/kb/use-web-apps-firefox-android.
  - Computer: Chrome's install icon at the right of the address bar (or ⋮ >
    Cast, save, and share > Install page as app); Edge's "App available"
    icon (or … > More tools > Apps). support.google.com/chrome/answer/9658361,
    support.microsoft.com/en-us/edge/install-manage-or-uninstall-apps-in-microsoft-edge.
  - Inside WhatsApp, Instagram or Facebook: open the page in the phone's own
    browser first. openpwa.net/reference/platforms/in-app-browsers/.
  - The menu words in Arabic, Indonesian, Malay, Turkish and French were not
    checked against phones set to those languages.
- Home with nothing added yet shows one step. If this phone holds figures
  from the calculator or My zakat, it shows them with one button to add them
  (`FromThisPhone` with `place="home"`); otherwise it shows "Add what I own".
  The old-prices notice, the price item in the getting-started list and the
  line against the nisab wait until something is added, since there is nothing
  to count before then. Once something is added, the notice has a plain title and one big
  "Use today’s prices" button. `agePrices` in `e2e/helpers.ts` backdates an
  account's saved prices in the test database, because the test server's
  clock cannot be moved.
- One way to ask (21 December 2026). "What do you have?" is one list,
  `src/lib/have-kinds.ts`: each kind's picture, its name (the guide's words,
  so every language has it), the calculator fields the guide asks about, and
  the account categories it is added as. The guide, setup (`BeginWizard`)
  and What I own (`AssetForm`) draw it with the same tiles
  (`HaveTiles.tsx`), and the pages hand the names down from the public
  messages (`haveText`). Kinds the account keeps no line for link to their
  pages. Setup's zakat day is the guide's answer's tiles
  (`ZakatDayTiles.tsx`), with the date under "Or another day" (`#hawl`,
  opened by `#hawl-other`); My zakat chooses its day with the same tiles. The calculator shows its currency with
  "Change" (`#calc-change-currency`) instead of asking it as a step; the e2e
  helper `calcCurrency` picks one.
- Less to read, for people new to phones (December 2026). The guide's Back
  and Next sit in a bar held at the bottom of a phone's screen, and the
  keyboard's Go key moves on, since each question is a form (a box with
  another box after it moves to that box first). "I don’t have this" sits
  beside "I’m not sure", empties the box and moves on. On the money
  questions, what to count is folded under "What to count". The answer is
  the zakat, what counts beside the nisab (`NisabLine`), and three numbered
  steps; the sums, the nisab choice and giving in parts are folded under
  them. At setup, figures already on the phone come in with one
  button, and adding something else is a smaller link. Home asks for one
  thing at a time: the welcome waits while this phone's figures are offered,
  and the getting-started list comes before the other tools. The Menu starts
  with the guide; signed in, it leaves out My zakat and "Move to a new
  phone", which keep a record on one phone only (`siteDirectory(locale,
  { account: true })`). Passwords have Show.
- My zakat (`/my`) is in all eight languages (`/[locale]/my`, words in
  `messages.my`). The shared helpers keep English defaults (`TODO_WORDS`,
  `SUMMARY_WORDS` and `YEAR_WORDS` in `src/lib/my-zakat.ts`, `PHONE_WORDS` in
  `src/lib/phone-features.ts`), and a test keeps `messages.my` the same as
  them. The zakat-day notice above every page, the header's My zakat chip,
  the Menu, the home page's "See all of it" link, the guide's and the
  calculator's links, and the home-screen app's shortcut now show in every
  language. Counts use `Intl.PluralRules` (`counted` in `src/i18n/config.ts`),
  with Arabic's two, few and many forms. Its links to English-only tools say
  so, as the footer does.
- Which year zakat given on the phone belongs to is decided in one place,
  `yearNow` in `src/lib/zakat-year.ts`, read by My zakat, the home page, the
  guide and the calculator. Giving begun up to 60 days after a zakat day is
  for that day; later, for the next. Given before the day, it counts when
  the day comes, and the year is closed only then. A closed year asks for
  nothing until the next day is 60 days away; before that it can be opened
  again (for two months), or the next year's started early. A year never
  closed goes into the record by itself, with what was left of it still to
  give. A price that moves after all of it is given changes nothing, but a
  changed figure does: the draft's `noted` and the record's `figures`
  (`figuresMark`) tell the two apart. `my` and the total beside the figures
  change together, through the functions there; do not write one alone.
- The top bar fits a 360-wide phone in every language. On a phone the
  language is its globe alone, and once the phone keeps something "My zakat"
  takes the place of "Sign in", which is then in the Menu, after the tools,
  with "Make an account" (`useKeptOnPhone`, the Menu's `account`). Signed in, a
  phone shows "My account" alone. A test checks the row in all eight.
- Where to give it (`/give`) is in all eight languages (`messages.give`,
  `GiveView`). `ToolPage` takes a `locale`; the evidence under each part
  stays in English and says so. The calculator's and the guide's answers
  link to it in every language, and so does the Menu.
- Ramadan giving (`/ramadan`) is in all eight languages too
  (`messages.ramadanPage`, `RamadanView`): the last-ten-nights plan, its
  calendar file and its Google Calendar note are in the page's language, and
  the Ramadan countdown's "Plan your Ramadan giving" link stays in it.
- Missed fasts (`/fasts`) is in all eight languages (`messages.fastsPage`,
  `FastsView`): the reasons and what follows from each, the count of days
  made up, fidya, kaffarah and broken oaths, and the Monday and Thursday
  reminder file (its alarm too, `weeklyCalendar`'s `alarm`). Bold parts of a
  line are marked `**…**` (`Bold`). Signed in, its tile on Home shows in
  every language (`EverythingElse`'s `TRANSLATED`).
- Sadaqah without money (`/sadaqah`) and bank interest (`/interest`) are in
  all eight languages (`messages.sadaqahPage`, `SadaqahView`;
  `messages.interestPage`, `InterestView`). The eighteen deeds keep only
  their keys and strengths in `src/content/sadaqah.ts`; their words, the
  hadith quoted and its source are in the messages, in Arabic in the
  hadith's own words. An English source's grade ("; graded hasan") shows
  only once a scholar has checked the gradings (`withoutGrade`), on today's
  deed as well as the cards; translations leave the grade out, and the key
  to the gradings (`EvidenceKey`) is in English, so a translated page shows
  `sourcesNote` instead until there are gradings.
- Zakat on a shop (`/shop`) is in all eight languages (`messages.shopPage`,
  `ShopView`; the planner's words in `shopPage.planner`). What else was
  counted is named with the calculator's words, as on My zakat, and nisab
  shows the tola where it is reckoned by the tola.
- "500.000" is five hundred thousand to one reader and five hundred to
  another. Every amount typed on the public pages is read with `readerMark`
  (`src/lib/calculator.ts`): a comma for decimals where the page's language or
  the browser's writes one, so an Indonesian page reads right on a phone set
  to English. What the browser keeps says which mark it was typed with
  (`decimal`), and a page read another way writes it again (`draftInMark`,
  `withDecimalMark`) before anyone types beside it. Prices and rates Mizan
  looks up go in through `typedNumber`, never as they came. A new tool that
  keeps an amount keeps its mark too. The account's forms hold plain numbers
  ("500000") and take them from `NumberBox`, never from `type="number"`, which
  goes by the browser's language alone. Rows pasted from a spreadsheet
  (`import-csv.ts`) go by the mark the figures themselves show, where one
  does. `e2e/amounts.spec.ts` covers all of them.
- Zakat for the family (`/family`) is in all eight languages
  (`messages.familyPage`, `FamilyView`; the planner's words in
  `familyPage.planner`). People are named inside sentences with
  `planner.say`, and a sentence that starts with a name gets its capital
  letter from the page's language. Where naming someone would mean changing
  the name itself (Urdu case endings), the sentence says "they" instead;
  `MAY_LEAVE_OUT` in `messages.test.ts` allows that one blank.
- The quiz (`/quiz`) is in all eight languages (`messages.quizPage`,
  `QuizView`). Its ten questions and answers are the ones on `applies` and
  `who` in the same language. The words above each picture carry their own
  punctuation ("…" only where the picture's name finishes the question). A
  missed question is asked again from `missedApplies` or `missedWho`, with
  the name's first letter made small unless `{label}` comes first.
- Crops and animals (`/farm`) is in all eight languages (`messages.farmPage`,
  `FarmView`; the planner's words in `farmPage.planner`). The animals to give
  are counted with `counted` (`planner.given`), so Arabic has its two, few
  and many, and two kinds are joined with the language's own "and"
  (`Intl.ListFormat`). The evidence under each part stays in English and
  says so.
- "Ask a question" (`AskView`) searches, in every language, the questions
  on the tool pages that are translated (where to give, Ramadan, missed
  fasts, sadaqah, bank interest, the shop, the family, the quiz, crops and
  animals), each leading to its page. The English search also has short
  answers for the pages still in English
  (`src/content/english-answers.ts`). Add a page's `faq` to `tools` in
  `answerGroups` when it is translated.
- The guide's first question offers the rest of what someone may have (a
  shop, a farm, family, bank interest, missed years) in every language
  (`messages.guide.have.also`; the answer's links in `guide.result.also`).
  A link to a page still in English says so; once that page is translated
  (`isLocalizedPath`), its link goes to the translation with no note.
- The Play Store app: `/.well-known/assetlinks.json` from `ANDROID_PACKAGE` and
  `ANDROID_CERT_SHA256`; the README has the Bubblewrap steps.
- CI runs on `master` (it used to target `main`, so it never ran on pushes).
  `esbuild` is a direct dev dependency so Dependabot's lockfile updates pass
  `npm ci`.
- Public `/calculator` with live prices (gold-api.com, frankfurter.app, and a
  currency-api fallback for non-ECB currencies), carried into a new ledger at
  setup. Static landing page, privacy, terms, sitemap, robots, social card,
  JSON-LD, optional Plausible on public pages.
- The pages shown when a page cannot be (`TroublePage`: not there, broken,
  offline) speak the reader's language, lead home rather than to a sign-in,
  and "Try again" loads the page anew. Every page carries their English
  (`src/i18n/trouble.ts`); the other languages (`trouble-words.ts`) are in
  the offline page itself and fetched for the other two. Change the date in
  `public/sw.js` with them: phones fetch the offline page again only when
  that file is new.
- Read-only one-click demo (`DEMO_EMAIL`); seed resets it with real-looking
  prices.
- `src/lib/api.ts` guards every route: `signedInUser`, `writableUser` (refuses
  the demo), `confirmPassword` (shares the sign-in lockout), `overRowLimit`,
  `readJson` (size-capped). The proxy refuses oversized bodies.
- Migrations through 0021: one-time tokens, email and reminder columns and
  two-step sign-in (to 0012), then phone moves, Google sign-in, tester
  feedback, Neighbours, phone reminders (0017), the account's language (0018),
  when a figure was last updated (0019), when an account was linked to
  Google (0020) and what the figures came to each day (0021).
- What I own draws the zakat year (`OwnTrend`): `figure_days` keeps one row
  for each day a holding, a debt, a price or the currency changed
  (`recordFigureDay` in `src/lib/figure-days.ts`, after the change is saved),
  and `src/lib/trend.ts` turns the rows into steps. They are in the backup,
  go with the account, and the privacy page tells of them.
- Eight languages on the public pages (`src/i18n`): the message files are
  typed against English, and a unit test checks placeholders and gaps. Pages
  under `[locale]` and `nisab/[currency]` use `dynamicParams = false`;
  `instrumentation.ts` filters the spurious log line Next writes for each 404
  there.
- `/nisab` and `/nisab/{code}` (59 currencies × 8 languages, ISR hourly).
- The inheritance, halal stock and qurbani tools are gone, to keep Mizan about
  zakat; `next.config.ts` sends their old addresses to the nearest page.
- Eleven guides at `/guides/[slug]` (`src/content/guides.tsx`), English only.
  Their claims about the calculator (25% default for long-term shares and
  pensions, the jewellery choice, debts due now) must stay true if those
  change.
- Optional email (`src/lib/email.ts`): confirmation, reset links, hawl
  reminders via `/api/cron/reminders`. Off unless configured. The
  confirmation link opens `/confirm-email`, whose button confirms (a POST to
  `api/auth/verify-email`): mail scanners open every link, and confirming on
  opening would confirm an address for whoever asked for the link, which
  Google sign-in trusts. Links sent before this land on the same page. The
  words are in `src/i18n/emails.ts`, in every language, put together by
  `src/lib/email-content.ts`: an email is in the account's language, and the
  page its link opens is too, on a phone that has not read Mizan before
  (`linkLocale`). The mosque desk's emails are in English, as the desk is.
- Two-step sign-in (`src/lib/totp.ts`, `api/auth/login/two-factor`,
  `api/account/two-factor`).
- Reminders that pop up on a phone (Web Push, no library:
  `src/lib/web-push-crypto.ts` follows RFC 8291 and 8292 and reproduces the
  RFC's worked example in its test). Every "Remind me" button (the guide's
  answer, the Ramadan countdown, My zakat, the dashboard and Year pages) asks
  the phone first and falls back to the calendar when it says no, cannot, or
  reminders are not set up (`ReminderButton`). The calendar way is
  `CalendarButton`: the file, or on Android, where Google Calendar cannot
  open one, Google's add-event link with the file second. On Android a
  phone that says no gets no file it cannot open; Google's link takes the
  button's place. The two Google words are `common.reminders.google` and
  `.file`. `e2e/android-calendar.spec.ts` answers the push key with none, so
  it tests the calendar way; its last test keeps the key. CI runs Chrome's
  headless shell, where `Notification.permission` is "denied" whatever a
  test grants, so `fakePushService` in `e2e/phone-reminders.spec.ts` makes
  up the phone's yes as well as its push service. No account:
  a push address, language, time zone and Hijri day (`push_subscriptions`).
  `/api/cron/push` runs at 06:17 and 18:17 UTC and sends only between 8 am and
  9 pm on the phone's clock: on the zakat day (up to two days late if runs
  are missed) and 4 to 7 days before Ramadan, once each, in the phone's
  language. Turning it on never sends at once (`sentAtStart`). **To switch it
  on:** `node scripts/vapid-keys.cjs`, and set both keys (and `CRON_SECRET`)
  in Vercel. Changing the keys later means each phone turns it on again.
- A microphone in every amount box where the browser can listen
  (`SpeakAmount.tsx`, in `MoneyInput`, and in the account's `NumberBox` with
  `speak`). `src/lib/spoken-amount.ts` reads the number in the words heard, in
  the page's language plus English: digits in any script, sizes (lakh, crore,
  ribu, juta, bin, mille, ألف), and halves and quarters (ڈیڑھ, ساڑھے, buçuk,
  setengah, demi). The browser's speech service hears the sound; Mizan gets
  only the words, in the browser. A new spoken form that fails: add it to the
  language's table and a line to `spoken-amount.test.ts`.
- "Watch how it works" on the home page (`WatchHow.tsx`, in the Start card's
  lower half; it took the place of a strip of five captioned pictures, so
  there is one way to watch, not two): the guide's own
  screens, drawn with the guide's words, played by a clock in about thirty
  seconds (four parts, timings at the top of the file). The picture is
  hidden from screen readers; the line under it (`landing.watch.captions`)
  is a live region and says the same. Sound reads each line where the device
  has a voice for the language. Less motion: four still pictures. The
  example is in US dollars in every language, like the home page's sample,
  so it is above the nisab everywhere. Its "Start now" goes where Start
  goes (`/guide?start`: what to have ready, then the first question).
- The account in the reader's language (`src/i18n/app`: one file per
  language, typed against English and checked by `app-messages.test.ts`).
  An account made from a page in another language keeps it
  (`settings.locale`, migration 0018); until one is saved, the language this
  device last read decides (the `mizan-lang` cookie, set by the translated
  public pages). Sign in, sign up, the password reset, setup, the menus,
  Home, What I own, how the zakat is worked out (`/zakat`), this year's
  zakat and the years kept (`/year`, `/year/snapshots/…`), what was given
  (`/giving`, with the eight groups in `t.give.groups`) and Settings
  (`t.settings`), its sign-in and security panel (`t.security`), What I own's
  spreadsheet import (`t.importSheet`) and the emails are translated. The
  nisab weight is written by `nisabWeight` (grams, or tola and grams), and the
  madhhab names' English must match `MADHHAB_LABELS`, which a test checks.
  Sentences with a link inside use `withParts`; which zakat counts
  toward the year is written by `windowDetail`; a change of amount is
  `formatMoney(…, { signed: true })`, so right to left its plus or minus sits
  where the language puts it. The kinds of holding are
  named in `t.assets` through `categoryWords`; their English must match
  `categories.ts` and `madhhab.ts`, which a test checks. Settings changes the language
  for every device; the demo changes it for that browser only. Server pages
  use `accountText`, client parts `useAppText()`, which also formats money
  and dates for the language. A part not yet translated sits inside
  `InEnglish`: English, left to right, with one line saying so. Server errors
  stay English in the code and are translated on the way to the screen
  (`inAccountLanguage`); the test checks that each translated error still
  appears in the code. A message is matched whole, so keep dates and amounts
  out of server errors (starting the next year early now says only that the
  year has not ended).
- `npm start` serves the standalone build (`scripts/start.cjs`).
- Docker image no longer installs OS packages; APP_URL is a build argument.
- Worth keeping to, since each was once got wrong:
  - Each account page asks who is signed in itself (`pageUser()`): going from
    page to page draws only the page, so the layout's check is not run again.
  - Whatever is kept for a time is cleared by the daily run (`dropExpired` in
    `src/lib/tidy.ts`), and what is kept, and for how long, is on `/privacy`.
  - What a new tool keeps in the browser goes in `src/lib/phone-features.ts`:
    the backup, the move to a new phone and "Not you? Start again" read it.
  - Pages without an account count in Umm al-Qura (`MY_CALENDAR`), and so does
    an account opened since 24 December; an older one keeps the calendar it has.

## Not yet done

1. **Native-speaker review of the translations.** They were written
   carefully but not checked by native speakers; fiqh terms especially
   (e.g. Malay *uruf*, Urdu *sahib-e-nisab*) deserve a second reader. So do
   the newer strings: the tola note, the local-practice notes, the salary
   answers in Malay and Indonesian, the footer and account labels, and the
   phone page (each step names a button as the phone shows it in that
   language; Urdu and Bengali keep the English names, as most phones there
   are set to English), the guide's "What to count", the phone-reminder
   lines (`common.reminders`), the microphone's (`common.voice`), the home
   page's "Watch how it works" lines (`landing.watch`), My zakat
   (`messages.my`: its counted lines, calendar notes and the move-phone
   steps), where to give it (`messages.give`), Ramadan giving
   (`messages.ramadanPage`, with the calendar notes), missed fasts
   (`messages.fastsPage`: fidya, kaffarah and oath wording above all), the
   eighteen deeds of sadaqah (`messages.sadaqahPage.deeds`: each quotes a
   hadith or the Quran in translation, so a scholar should check every
   one), bank interest (`messages.interestPage`), the shop page
   (`messages.shopPage`), the family page (`messages.familyPage`: the
   relations and the sentences that name people), the quiz (`messages.quizPage`:
   the questions asked again with the score), crops and animals
   (`messages.farmPage`: the names of the animals given, and the maund) and
   the guide's extra choices
   (`guide.have.also`, `guide.result.also`), money lent and borrowed
   (`messages.debtsPage`: the note sent to the other person and the
   pay-back reminder; each line comes in two forms, with a name and
   without, so no language has to bend a name, and Turkish says
   "{who} adlı kişi" for the same reason), the registered accounts' lines
   (`calc.accounts`: the tax and penalty words, "defined contribution" put
   plainly, and the views behind each way of counting), the independence
   and gifts pages (`independencePage`, `donatePage`: the hadith of the
   three deeds that continue, and "sadaqah jariyah" in each language;
   Bengali says সদকায়ে জারিয়া), the signed-in
   account's words (`src/i18n/app`; the calendar feed's Android line,
   `settings.calendar.androidHow`, names Google Calendar's own menu items,
   which should match what Google shows in that language; newest are the
   statement (`statement`), closing the year (`closeYear`: the forgotten
   things, with fiqh hints, and Quran 2:280 in translation), sign-in and
   security (`security`), the spreadsheet import (`importSheet`) and the
   zakat day's calendar file and feed (`calendarFile`)), the emails
   (`src/i18n/emails.ts`), the pages shown when a page cannot be
   (`src/i18n/trouble-words.ts`), and the number
   words in
   `src/lib/spoken-amount.ts` (a native speaker saying amounts into a phone
   is the real test).
2. **Translate the rest.** Still in English: the mosque desk (`/partner`,
   `PartnerDesk`), the mosque kit, `/neighbours`, `/guides` and `/method`
   (their rulings wait on a scholar's sign-off; see 4), `/privacy` and
   `/terms`, and the admin pages. The calculator is translated whole,
   registered accounts included, and so are `/independence` and `/donate`
   (an about page passes `AboutFrame` a function of the language, as
   `IndependenceView` does, so signed in it reads in the account's language).
   Every free tool now reads in every language, so
   `ENGLISH_TOOL_PATHS` is empty; a new tool that starts in English goes on
   it (footer links then say so in each language, and the home page's "pick
   up where you left off" card adds `common.inEnglish`). To translate one,
   give its words a section in `src/i18n/messages`, pass `locale` to
   `ToolPage` (as `GiveView` does), add its path to `isLocalizedPath` and the
   sitemap's list, take it out of `ENGLISH_TOOL_PATHS`, and add
   `src/app/[locale]/<tool>/page.tsx`. A signed-in page not yet translated is
   wrapped in `InEnglish`; take the wrapper away when it is.
3. **Every year.** The local notes carry yearly figures: Pakistan's bank
   deduction threshold (Rs503,529 for 2026, from the State Bank's notice) and
   BAZNAS's income nisab (Rp7,640,144 a month for 2026). Update them in
   `src/content/local-rules.ts`, the evidence for `salary` and the Malay and
   Indonesian salary answers when the new figures are announced. After each
   year's iOS and Android releases, check each browser's steps and pictures
   on `/phone` on real phones (the sources are listed under `/phone` in
   "Done"): menus move and button names change, as Safari's did in iOS 26
   and Chrome's in 2026. Then rerun `scripts/phone-screenshots.mjs` if the
   home page has changed.
4. **A scholar's review of this round's rulings**: the tola weights, the
   income-zakat framing, and each way of counting a registered account. The
   method page lists them under "What changed in 1.0".
5. **Email provider.** Only Resend's HTTP API is wired (plus a file outbox
   for development). SMTP would need a dependency such as nodemailer.
6. **`<html lang>` on translated pages** is set after hydration; the content
   wrapper carries `lang`/`dir` from the server. A second root layout would
   fix the document element too, but needs Next's `global-not-found`, still
   experimental in 16.4.
7. **Contributor agreement.** The code is AGPL-3.0-only (`LICENSE`). The
   owner, as the only copyright holder, can still relicense or sell
   commercial licenses; before accepting outside contributions, add a CLA if
   that option should stay open.
8. Live price sources were exercised only through mocks in tests. The
   "Live site" workflow (`monitor.yml`) checks them on production every two
   hours; set the repository variable `PRODUCTION_URL` to the real domain.
9. Tailwind 4 / ESLint 10 majors are pending; each is its own change.
10. TOTP secrets are stored as-is (like most apps). Encrypting them with a
   server key would protect them in a stolen database backup.

## Conventions

- Commit as the repo owner.
- Money is stored to the cent; add with `sumCents`.
- New schema: edit `src/db/schema.ts`, run `npx drizzle-kit generate`.
- Every new write route starts with `writableUser()` and reads its body with
  `readJson()`.
- Public pages go in `PUBLIC_PATHS` (`src/lib/analytics.ts`) and the sitemap;
  app pages stay out of both. Free tools are listed once in
  `src/lib/public-tools.ts`.
- New public strings: add to `src/i18n/messages/en.ts`; TypeScript then
  requires every other language to have them.
- One-time secrets (email links, sign-in tickets) go through
  `src/lib/one-time-tokens.ts`; a password change calls `revokeSignInTokens`.
