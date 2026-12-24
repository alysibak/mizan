# Mizan (الميزان)

**Islamic wealth, in balance.** A free, private zakat calculator and ledger.
Weigh what you hold against nisab with live metal prices, keep your hawl on the
Hijri calendar, record zakat and sadaqah, and close each year with a clear
statement.

> Mizan is a personal estimation aid, not a substitute for scholarly guidance.
> Scholars differ on several of the rulings reflected here. For your specific
> situation, consult a qualified person of knowledge.

---

## Why this exists

This is the spiritual successor to PocketChange. PocketChange did one thing well
and then died, because its core feature was wired to a paid third-party trial.
When the trial ran out, the app was finished.

Mizan is built on the opposite principle: **nothing in the critical path
expires.**

- The database is SQLite (a local file, or free hosted [Turso](https://turso.tech)).
  No managed instance to keep alive.
- Authentication is self-hosted (bcrypt password hashing plus revocable,
  database-backed sessions). No third-party auth service.
- Nisab depends on gold and silver prices. A free, keyless source can suggest
  today's prices, but the figure you confirm is the source of truth, and
  everything works with no outside service at all. When a ledger's saved
  prices go stale, the balance page offers today's in one tap; it never
  changes them on its own.

You can clone this, run `npm install`, and it works. In five years it will still
work.

## Features

**For everyone, no account**

- **One way in.** The home page has one big Start button (about three
  minutes, one question at a time; free, no sign-up, stays on the phone) and,
  under it, "Watch how it works": the guide playing itself in thirty seconds
  (below). Start first shows what to have near (the bank app, cash, gold,
  money owed, bills due), then the guide, full screen with nothing else on it.
- **It remembers you.** Someone coming back (by the logo, a reload, or days
  later) is greeted with "Welcome back" instead of the Start button: their
  zakat in large type, what is still to give, their zakat day, and "See my
  answer" (one tap to the answer) or "Change my answers". Someone who
  stopped part way sees which question ("You stopped at step 3 of 4", with
  its picture) and "Carry on", which opens that same question. The guide
  keeps its place, what was tapped and which amounts were guesses in the
  browser (`mizan-guide-v1`, saved and moved with everything else); a
  script in the root layout decides before the first paint, so the Start
  button never flashes up for someone coming back. Clearing the figures
  clears the place too. "Not you? Start again" on the welcome card (after a
  yes to "Clear everything you entered?") clears the figures and the place,
  keeping the currency and today's prices, for a phone shared in a family or
  at a mosque's clinic table. What My zakat and the tools keep is asked about
  by itself, as it may be somebody's record of years.
  Signed in, Mizan knows it: the logo inside the account leads to the
  account's home, and the home page greets them with "Welcome back" and "My
  account" as the big button (beside whatever this phone holds) instead of
  the Start button, with the guide still offered.
- **Gold jewellery is never left out unsaid.** The guide's jewellery
  question asks "Is it counted for you?" first, before any weighing, with
  "Not sure which you follow? Counting it is the cautious choice." When
  jewellery entered is not counted, the answer says so with its value and
  what the zakat would be in the Hanafi view, and the choice is one tap
  away there; My zakat says the same beside the figure, and lists it as
  "not counted" rather than $0.
- **Money lent and borrowed** (`/debts`), in every language. Written down as
  the Quran asks (2:282) in two taps and an amount: who owes you, who you owe,
  part payments, a reminder on the pay-back day, "forgive it" (2:280), and a
  note to send the other person on WhatsApp, each in the page's language. It
  stays on the phone, joins
  My zakat's list and to-dos (a repayment due), is saved and moved with
  everything else, and can put what is owed each way into the zakat
  figures.
- **Step by step** (`/guide`), the one way in. It opens with "What do you
  have?" as pictures (cash, bank, gold, jewellery, silver, something else,
  then a shop, crops or animals, family money, bank interest and missed
  years), then asks only about what was tapped, one question a
  screen, each saying what to count and why. With today's prices known,
  silver sets the minimum and the gold-or-silver choice waits, folded, in
  the answer. Each question is a screen of its own: its picture, large, the
  question, and one big box. The answer is a screen of its own too: the
  zakat in large type, what counts beside the nisab, then three things to do,
  numbered: give it (who can receive it, and what has been given so far),
  remember next year (today or 1 Ramadan as the zakat day, the same day My
  zakat keeps, and a calendar reminder), and keep it on this phone. How it
  was worked out is a tap away, then the pages for anything else they have. The old `/start` page redirects here,
  in every language.
- **Not sure of an amount?** The money questions (cash, the bank, debts)
  offer four round amounts to tap, sized to the visitor's currency from the
  dollar rate that comes with today's prices ($100 · $500 · $2,000 · $10,000;
  Rs 20,000 · 100,000 · 500,000 · 2,000,000), so no one has to type. A tap
  fills the box. The other amounts have "I'm not sure": a tip for that kind
  of wealth (pieces of gold by picture, a jeweller to weigh them). Either
  way the amount is kept as a guess, with where to find the real figure, and
  named again in the answer so no one gives on a guess without checking. In
  every language.
- **Report a problem** (`/report`), from the Menu and footer of every page,
  in every language: what kind, what happened, and the page it came from;
  read on `/admin/feedback`. When a page breaks in someone's browser, it
  reports itself there too: the error and the page, never what was typed.
- **Can I give zakat to…?** (`/who-can-receive`). Fifteen people a beginner
  asks about (parents, children, a husband or wife, brothers and sisters,
  other relatives, the poor, people in debt, students, charities, mosques, a
  Sayyid, someone not Muslim, the well-off, one's own workers), each with the
  short answer in view (yes, yes if in need, no, most scholars say no,
  scholars differ) and the reason a tap away.
- **Do I pay zakat on…?** (`/what-counts`). Sixteen things beginners ask
  about (the home they live in, a car, salary, savings for Hajj or a wedding,
  coins and bars, worn jewellery, gems, land to sell or to build on, rented
  property, shop stock, money lent, shares, crypto, pensions, savings
  certificates), each with the short answer in view and the reason a tap away.
- **Where this comes from** (`/sources`). Each rule beside the verse or hadith
  it rests on (cited by collection, since numbering differs by edition).
- **Ramadan countdown.** Today's Islamic date and how far off Ramadan is on the
  home page, the beginner's page, and the fitrana page, with a calendar
  reminder a week before; during Ramadan, the day of it and a nudge to give
  Zakat al-Fitr before the Eid prayer. Worked out in the browser, so a static
  page still counts from today.
- **Given so far.** Anyone who gives in parts notes what they have given and
  sees what is left, on the calculator and the walk-through, kept on the
  device. The walk-through also reminds people that each person in a family
  pays on their own wealth, and its answer can be shared to WhatsApp.
- **A poster for the mosque** (`/poster`), in every language: one A4 page
  with a QR code that opens the beginner's page in that language.
- **Put Mizan on your phone** (`/phone`), in every language, for people who
  have never added a website to their home screen: Chrome's own install
  button where it offers one, otherwise a picture guide for the browser in
  hand, picked before the page first shows. Safari and Chrome on an iPhone,
  and Chrome, Samsung Internet and Edge on Android, have a big number and a
  picture for each step: a real screenshot of Mizan with that browser's bars
  and menus drawn over it, in the page's language, and a red ring round the
  one thing to tap. Firefox and computers get the steps in words. A row of
  browser names switches to another, and a page opened inside WhatsApp,
  Instagram or Facebook first says to open it in the phone's own browser. On
  a computer it shows a code that opens the page on the phone; a helper can
  show the same code to someone else, or send the page on WhatsApp.
- **A mosque kit** (`/mosque-kit`, English): a zakat clinic in three steps,
  the imam's notes and the volunteers' guide (each prints on its own), and a
  slide with a full-screen page of its own (`/mosque-kit/slide`).
- **Tola.** Where gold is weighed in tola (PKR, INR, BDT), weights are typed
  in tola by default (grams a tap away) and prices show per tola as well as
  per gram, in the calculator, the walk-through, and the nisab pages.
- **Works with a weak signal.** Once opened, the home page, the beginner's
  pages, the calculator, and the nisab pages open again offline; pages
  inside an account are never kept.
- **A home-screen app in your language.** Added to the home screen from an
  Urdu page, Mizan opens in Urdu (and so on for every language), with
  long-press shortcuts in that language: find out if I have to pay, ask a
  question, Zakat al-Fitr and My zakat. It opens on the home page; signed in,
  the header there offers "My account".
- **Amounts in words.** Under every money box, a large amount is also
  written the way people say it: "25 lakh" or "1.2 crore" for rupees and
  taka, "2.5 million" elsewhere, and in each language's own words (لاکھ,
  লাখ, juta, milyon). An extra zero typed by mistake shows at once.
- **Zakat al-Fitr** (`/zakat-al-fitr`), in every language: the household's
  fitrana from the amount the local mosque announced, with who gives it, how
  much, when, and where the schools differ.
- **Missed years** (`/missed-years`), in every language: for someone who has
  never paid, reassurance first, then a tally of what past years owe (one
  rough figure, or one per year), a plan to pay it monthly, a "given so far"
  tracker kept on the device, and plain answers on where scholars differ.
- **Ask a question** (`/ask`), in every language: one search box over every
  answer on the site (what counts, who can receive, the FAQ, Zakat al-Fitr,
  missed years, the words explained). It matches word beginnings without
  accents or harakat, past Arabic "al-", and Urdu endings (سونا finds سونے);
  without scripts the full list shows.
- **Share one answer.** Each answer on "Do I pay zakat on…?", "Can I give
  zakat to…?", and the search has its own Share button (WhatsApp, copy, or
  the phone's share sheet); the link (`/who-can-receive#parents`) opens on
  that answer, unfolded.
- **A paper worksheet** (`/worksheet`), in every language: one A4 sheet to
  fill in with a pen (what you have, what you owe, the nisab, C ÷ 40), with
  a code to today's nisab, for people who prefer paper and volunteers
  helping elders.
- **Urdu in Nastaliq.** Urdu pages use Noto Nastaliq Urdu, the script
  readers in Pakistan and India know, loaded only on Urdu pages.
- **For people who find reading hard.** "Listen" reads the beginner's page,
  each step of the walk-through, and each answer aloud in the device's own
  voice for the page's language (and hides itself where the device has none,
  rather than reading Urdu in an English voice). "AA" in the header makes
  every page a size larger, remembered on the device and applied before the
  first paint. Each step of the walk-through has a picture.
- **Say the amount instead of typing it.** Where the browser can listen
  (Chrome, Edge, Safari), every amount box has a microphone. Mizan reads the
  number in what was heard, in the page's language or in English, digits in
  any script and the words people use: "2 lakh 50 thousand", "ڈیڑھ لاکھ",
  "dua puluh lima ribu", "deux millions et demi", "iki buçuk milyon"
  (`src/lib/spoken-amount.ts`). What was heard is shown under the box, with the
  amount in words, so a mishearing shows. Mizan receives no sound or words.
- **Watch it once.** "Watch how it works" on the home page plays the guide by
  itself in thirty seconds: the tiles tapped, the amounts typed, then the
  answer, with one line under each part in the page's language (read
  aloud with the sound on). It can be paused and watched again. With less
  motion asked for, the four parts are still pictures instead.
- **Pictures before words.** What someone has is asked with a picture for
  each kind, the eight groups of 9:60 are picture cards, and every answer on
  "Do I pay zakat on…?", "Can I give zakat to…?", and the search has its own
  picture. The drawings are numbers and icons, so they read the same in every
  language; each carries its meaning in words for screen readers.
- **Evidence behind every answer** (`src/content/evidence.ts`). Each answer
  on "Do I pay zakat on…?" and "Can I give zakat to…?" folds out its proofs,
  each tagged Strong (Quran, Bukhari and Muslim, scholarly consensus), Sound
  (other sound hadith, the Companions' practice), or Maybe (weak or disputed
  hadith, scholars' reasoning), with where it is found. Where scholars
  differ, each view is listed with who holds it and its own evidence. Hadith
  are cited by collection and narrator, not number. In English for now; it
  wants review by a qualified scholar before it is relied on.
- **Over or under, at a glance.** Mizan means balance, so every answer sets
  what counts beside the nisab: a bar, with a mark on it where the nisab is.
  Below the nisab the words and the bar turn amber, so "over or under" is
  visible before any number is read. The walk-through's answer, the
  calculator's result, My zakat, the shop and family pages and the account's
  home all draw it the same way.
- **Gold by picture.** Someone who has never weighed their jewellery taps
  "I don't know the weight" and adds the pieces they own (rings, earrings,
  nose pin, chain, bracelet, bangle, necklace, coin), each drawn and given a
  typical weight. Mizan adds them up, in grams or tola, says plainly that it
  is a rough guess, and suggests a jeweller for the real figure.
- **Where to give** (`/give`): who first, drawn as a ladder from
  relatives in need to where need is greater; six questions to ask a
  charity, ticked off one by one; and why to give quietly and soon, each
  with its evidence. The walk-through and the calculator link to it once
  zakat is due. This and the tools below are in every language.
- **Bank interest** (`/interest`): "my bank paid me interest,
  what now?" The amount is drawn apart from your own money, with three
  steps: give it away hoping for no reward, it is not zakat, and count the
  account without it. How to stop it coming, interest you pay, and the
  views on past interest are covered, with the evidence.
- **Sadaqah without money** (`/sadaqah`): for people who think
  charity is only for the rich. Eighteen kinds of sadaqah the Quran and
  hadith name (a smile, a kind word, moving harm off the road, water,
  planting, spending on your family, giving a debtor more time), each a
  picture card that opens to its source with a strength tag. One is "today's
  sadaqah", the same for everyone each day, with another a tap away and a
  WhatsApp share. Nothing is counted or kept: sadaqah is given and let go,
  under the hadith "Do not count what you give, lest Allah count what He
  gives you" (Bukhari and Muslim, from Asma').
- **Zakat quiz** (`/quiz`): ten picture questions, one at a time
  ("Do I pay zakat on… the home you live in?", "Can I give zakat to… my
  brother or sister?"). Tap Yes or No and see at once whether it was right
  and why, then a score with links to the answers missed. The questions
  and answers are the ones on the two answer pages, so they never drift.
- **Family zakat** (`/family`): zakat is owed by each person on
  what is theirs, so a card for each (me, wife or husband, sons, daughters,
  parents) with cash, gold by weight and karat, and debts, each with its own
  line against the nisab and answer. When adding everyone together would wrongly make
  zakat due, the page says so and names who is under the nisab alone. The
  views on children's wealth and paying for someone else are spelled out.
  Kept in the browser only.
- **Shop zakat** (`/shop`): for shopkeepers, starting with
  pictures of what counts (goods for sale, the till, money customers owe)
  and what does not (the shop, shelves, fridges, scales, the van). Then the
  figures, with personal savings added because the nisab is the owner's,
  suppliers taken off, and the answer against the nisab.
- **My zakat** (`/my`): one person's zakat year in one place,
  fed by every page and kept on the phone, laid out as the guide's answer
  is: this year's zakat in large type, then three numbered steps (Give it,
  Your zakat day, Keep it safe), each ticked once done. "I gave all" notes
  what is left in one tap; "I gave part of it" opens the form for an
  amount, who and when. How it was worked out, the monthly plan and the
  other day choices are folded until tapped. A first visit sees two steps:
  work it out, then choose a zakat day. "Change my answers" opens the
  guide on its first question (the calculator when there are registered
  accounts or other currencies, which the guide does not ask about).
  Choose a zakat day (1 Ramadan,
  today, or any Hijri date) and get a countdown and a calendar file with a
  reminder a week before and on the morning, for the next five years. This
  year's zakat comes from the same figures as the calculator, the guide,
  and the shop page; payments are noted with who and when and add to what
  has been given; once all is given, the year closes into a record kept
  year after year. Past years, crops and animals, bank interest to give
  away, the family, Zakat al-Fitr, missed fasts and Ramadan all
  show with a link back; what else is waiting (bank interest to give away,
  fasts to make up, a repayment due) is listed under "Also to do", and a
  zakat day two weeks away or prices that have moved are said beside the
  figure. A
  copy can be saved as a file and restored on another phone. Two weeks
  before the zakat day, a line at the top of every page says how many days
  are left and links here (dismissed until the next year).
  What is left can be spread over the months before the zakat day, in
  round shares, with a calendar reminder each month; the plan moves on once
  this month's share is noted. Zakat whose day has passed and is not yet
  closed is never spread: My zakat asks for it now.
  This year's figures can be sent, by the visitor's choice, to family or
  an imam to check (the phone's share sheet, or WhatsApp and copy). The
  guide's answer offers the same zakat day (today or 1 Ramadan, or the one
  already chosen), and its "Remind me next year" makes today the zakat day
  if none is chosen.
  Once a zakat day is chosen, My zakat offers a place on the home screen
  (the browser's install button, or the steps for Safari), the same hint
  the dashboard shows; dismissing one dismisses both.
- **Reminders that reach the phone.** "Remind me" on the guide's answer, My
  zakat, the Ramadan countdown and the account's zakat day sets a reminder
  that pops up on the phone (a week before Ramadan, or on the zakat day, in
  the phone's language) wherever the phone can have one and the site has
  reminder keys (`VAPID_*`, below). Where it cannot (no keys, an iPhone
  before Mizan is on its home screen, or a phone that said no), the calendar
  does it: the calendar file on iPhones and computers, as before, and on
  Android, where Google Calendar cannot open a file (Google imports files
  only on a computer), Google's own add-event link in a new tab, with "Or
  download the calendar file" kept below it. The calendar-only reminders (a
  debt's pay-back day, the monthly plan, the last ten nights, fasts to make
  up) use the same link on Android. A link holds one event, so the guide's
  answer, the Ramadan countdown and a debt's pay-back day add their one day; My zakat adds the next zakat day (it comes about 11
  days earlier each year, so the note asks to come back for the next one)
  and the next day of the Islamic year, with the rest listed in its note;
  the monthly plan repeats each month from the next share; the last ten
  nights repeat each evening, with each night's amount in the note; fasts to
  make up repeat on Mondays and Thursdays until Ramadan. The private
  calendar feed gets "Add to Google Calendar" on a computer, and on Android
  a line on adding it from a computer, the only place Google subscribes by
  link.
- **Fasts I missed** (`/fasts`): tap why the fasts were missed
  (illness or travel, a period or childbirth, pregnancy or breastfeeding,
  too old or ill to ever fast, broken on purpose, a broken oath) and see
  what follows, with the evidence and where scholars differ. Count the days
  to make up and tick each one off, with a calendar reminder on Mondays and
  Thursdays until Ramadan; fidya and kaffarah are worked out from what
  feeding one person costs (or the Zakat al-Fitr amount). My zakat lists
  what is left and puts it on the to-do list, first when Ramadan is near.
- **Move to a new phone, without an account.** My zakat (or the Menu) makes
  an eight-character code and a picture to scan. The browser seals every
  `mizan-*` key with AES-GCM under a key derived from the code (PBKDF2, so
  that trying every code would take years), and sends only the sealed copy,
  filed under a hash of the code (`/api/move`). The new phone scans the
  picture (`/my#move=CODE`: a browser never sends what follows the `#`, so
  the code stays out of the server's logs) or types the code, collects
  the copy once (`/api/move/claim`, a POST so no preview can use it up), and
  opens it locally. A copy is deleted when collected; after 30 minutes it no
  longer can be, and the daily run clears it. Both ends are rate limited per
  hashed network address.
  Opening an account brings it along: the hawl starts on the last zakat
  day, and each noted payment becomes a zakat record in the ledger. Signed
  in, My zakat sends the visitor to their ledger instead of starting again.
- **From this phone.** Someone already signed in who works out their zakat
  on the calculator or the guide is offered "Add to my account" instead of a
  new account. The holdings page lists those figures, and the payments
  noted in My zakat, above what the ledger holds, each with a tick to leave
  out what is already there; the dashboard says when some are waiting.
- **Search from anywhere.** The Menu opens with a search box, in the page's
  language, that goes straight to the answers for that word.
- **One set of figures for one person.** The calculator, the guide, the shop
  page, the family page's "Me" card and My zakat all read and write the
  same figures, so nothing is typed twice or counted twice. The farm,
  interest and Zakat al-Fitr pages remember what was typed.
- **Built around what a visitor is trying to do**, not around the footer:
  - A **Menu** button in a top bar that stays in view on every page, in
    every language, opens everything as pictures in three groups: work out
    my zakat, give it, learn. Signed in, the same Menu sits in the app's
    header and sidebar, and Home lists everything else (what the phone's
    tools are keeping, then the tools not used yet), so signing in never
    hides the rest of Mizan. The footer keeps a few doors only.
  - **Pick up where you left off**: under the welcome, a returning visitor
    sees their catch-up plan, their missed fasts, and their family's cards,
    each with one Continue button. Read from the browser only.
  - **Questions** (`/ask`) open as a few folded topics (common questions,
    what counts, who can receive, Zakat al-Fitr, missed years, words);
    typing searches all of them. Tool pages lead with the tool, and their
    explanations and questions are folded under their headings.
  - Every new tool ends with **What next?** picture buttons straight under
    the tool, so no page is a dead end. Tool pages no longer end in a wall
    of every other tool; the Menu lists them.
  - **Made for someone unsure**, from walking each journey on a phone: the
    home page's main button opens the one-question-at-a-time guide (the
    full calculator is in the header); each guide step comes to the top of
    the screen with its Next button in view; the nisab and jewellery
    questions say what to do when not sure; the result shows one bar, not
    two the same, and no Back beside "Change my answers". Tapping a tile in
    "What do you have?" shows a "Your plan is ready" bar on phones. My zakat
    follows its own to-do list (this year's zakat, then what is given, then
    the zakat day), has one main button per card with the rest as links,
    shows the Gregorian date beside each zakat day choice, and offers
    nothing to keep safe until something is kept. The fasts page asks only
    what the chosen reason needs.
  - **Opening an account in two steps.** "Choose your zakat day" with the
    guide's answer's two tiles (Today, or 1 Ramadan and when it next comes;
    the day kept in My zakat too), and any other day typed under "Or another
    day"; the year starts on the day's last coming. Then "What do you have?"
    with the guide's tiles, one picked. The currency is the visitor's own and
    today's gold and silver prices are looked up as setup opens, both shown
    on the first step with "Change" beside them, so nobody is asked a price
    they cannot know; the nisab, calendar and school keep what most people
    use, and Settings changes them.
  - **Readable everywhere.** Field names are full size in ordinary case,
    nothing is smaller than 14px, every button and folded row is at least
    44px tall, estimates are shown in whole money, and dates read "19 Oct
    2026". The home page asks "How much zakat do I owe?" and carries the
    number typed there into the guide, which no longer asks for the
    currency. Settings folds into parts that each save on their own.
  - "Ask a question" finds the tools' answers too, in every language
    ("goats", "interest", "shop"); the English search has a few more
    ("my wife's gold").
- **Crops and animals** (`/farm`): zakat for farmers. The harvest
  by weight (kg or maund) and how the land was watered gives a tenth, half
  a tenth, or three quarters of a tenth, drawn as ten sacks with the share
  filled in, against a nisab of about 653 kg. Sheep and goats, cows and
  buffalo, and camels are counted against the tables of Abu Bakr's letter
  and the hadith of Mu‘adh, and what is owed is drawn as the animals
  themselves, each with its age. Animals fed or kept for work, and the
  Hanafi and Maliki views, are spelled out; the evidence for both folds out
  below.
- **Ramadan giving** (`/ramadan`): the three things in the order
  they come (zakat, the last ten nights, Zakat al-Fitr), with a planner that
  spreads a sum over the last ten nights, twice as much on the odd ones if
  wished, and a calendar file with a reminder each evening. During Ramadan it
  covers only the nights still to come. The countdown on every Ramadan card
  links here.
- **Zakat calculator** (`/calculator`). The currency is not asked again: it
  is the visitor's own (picked from their region or from any public page
  they used before) and is shown as the guide shows it, "Amounts in CAD ·
  Change". Today's gold and silver prices are fetched afresh on every visit
  unless they typed their own. Then two steps, what you own and what you
  owe. On a phone it is 5.2 screens long (it was 6.1): the cards are
  tighter, printing is left to wider screens, and "Keep this" waits until
  there is something to keep. The everyday holdings (cash, bank,
  gold, silver, jewellery) come first; shares, crypto, business stock, money
  owed, and pensions wait behind "More kinds of wealth", and the points
  scholars differ on (gold or silver nisab, lunar or solar year) behind "How
  zakat is counted", already set to the common choices. A result that is due
  ends with what to do now. It runs in the browser; figures stay in that
  browser's storage and come along into a new account at setup.
- **Eight languages.** The landing page, the beginner's page, the calculator,
  its FAQ, and the nisab pages read in English, Arabic, Urdu, Bengali,
  Indonesian, Malay, Turkish, and French (`/ar`, `/ur`, `/bn`, `/id`, `/ms`,
  `/tr`, `/fr`). Bengali calls the tola by its local name, bhori (ভরি). A
  language menu sits in the header on every screen size, and a visitor whose
  browser (or earlier choice) prefers another language is offered the page in
  it, in that language. Arabic and Urdu are right to left with an
  Arabic-script face, and amounts typed in Arabic-Indic digits work. Every page
  links its translations for search engines. An account made from a page in
  another language keeps that language on every phone and computer: signing
  in, setup, the menus, Home, What I own (bringing in a spreadsheet too), the
  zakat and this year's pages, the printable statement, the three steps that
  close the year, what was given, and Settings (sign-in and security too) read
  in it, and so does the zakat day's calendar file and feed; Settings changes
  it. The calculator's lines for registered accounts (RRSP, 401(k), SIPP and
  the like) read in every language too, each account keeping its own name,
  and so do the pages on Mizan's independence (`/independence`) and on gifts
  to keep it going (`/donate`). Still in English: the mosque desk, the mosque
  kit, Neighbours, the guides and the method (their rulings wait on a
  scholar's sign-off), privacy and terms, and the admin pages. A link to one
  says so in the reader's language, and signed in they say so in the
  account's language.
- **Nisab today** (`/nisab`, `/nisab/{currency}`). Today's silver and gold
  thresholds in every currency, refreshed hourly, each with a link that opens
  the calculator in that currency. A shared nisab link previews that day's
  figures in WhatsApp and other apps, and both the calculator and the nisab
  pages have share buttons (the phone's share sheet, or WhatsApp and copy
  link). Shared text never includes anything a visitor typed.
- **Guides** (`/guides`). Zakat on gold and silver, savings, shares and funds,
  cryptocurrency, pensions, and property; and for one's own situation: mahr
  and wedding gold, a first zakat as a new Muslim, an income that goes up and
  down, students, and family abroad. What counts, how to value it, and where
  the schools differ, each ending in the calculator.
- **Read-only demo** (optional). One click on the sign-in page opens a sample
  ledger nobody can change.

**With a free account**

- **Zakat engine.** Pure, tested functions that net your assets against
  deductible liabilities, compare the result to nisab on the gold or silver
  standard, and apply 2.5% (with a solar-year adjustment if you reckon on the
  Gregorian calendar). Indicative versus payable once the hawl is tracked.
- **Ledger.** Cash, bank, gold and silver (by value or by weight), jewellery,
  shares held to trade or for the long term, crypto, business stock, money owed
  to you, pensions, and holdings kept in other currencies at your own rate.
  School-profile defaults for disputed items. CSV import.
- **Hawl on the Hijri calendar.** Umm al-Qura, as on every page without an
  account, or tabular, chosen in Settings. Restart after a dip below nisab, and
  a private calendar feed so your own calendar app reminds you of the
  reckoning day (on a computer, one link adds it to Google Calendar).
- **Closing the year, step by step.** Setup wizard, then three steps on the
  zakat day (anything forgotten, give your zakat, close the year). Closing
  keeps a copy of the year, with a note to next year if wanted, and starts
  the next year's count in the same tap. A printable statement.
- **Plain words in the account.** The tabs are Home, What I own, Zakat and
  Give. Home opens with one sentence: whether zakat is owed, about how
  much, and when. The account pages say "your zakat day", "what counts",
  "keep a copy" and "debts you owe" where they used to say hawl, reckoning,
  freeze and deductible liabilities. Rare fields (reminder dates, notes, who a gift went to)
  stay folded away until asked for. What I own adds a holding from the
  guide's "What do you have?" tiles, in the guide's words and order:
  "Something else" opens the full list of kinds, a shop is added as goods
  for sale with a link to the shop page, and crops, family, bank interest
  and missed years link to their own pages, since the account holds no
  such line. Once the figures have changed on a second day, it draws what
  you own across the zakat year, with each change in a list.
- **Giving log.** The zakat given, Zakat al-Fitr, and interest given away,
  with optional asnaf tags. Nothing asks for sadaqah to be noted (it can be,
  for anyone who wants to). Only zakat clears what is owed for
  the cycle, and a payment after the hawl falls due counts toward that cycle
  only. CSV export for receipts season.
- **Forgiving a debt**, from What I own when someone owes you money: it
  comes off what you are owed, so it is no longer counted, and nothing is
  written down as charity.
- **Your account.** Change password (signs out other devices), one-time
  recovery codes, two-step sign-in with any authenticator app, sign out
  everywhere, download or restore a full backup, and delete the account with
  everything in it.
- **Email, if the server sends it** (optional, off by default). Confirm your
  address, reset a forgotten password by link, and opt in to a reminder a week
  before your hawl day and on the day, each in the account's language. Emails
  carry a date and a link, never amounts.
- **On your phone.** An installable web app with dark mode and an offline
  notice. The main pages are audited against WCAG 2.1 AA in light and dark on
  every change.

**Honesty pages:** `/method` (how it works: the sum, the zakat day, what is
fixed, what is an estimate, and how to check it yourself; `/trust` redirects
here), `/privacy`, and `/terms`.

**Removed to keep it simple:** the inheritance calculator, the halal stock
screen and the qurbani shares (not zakat, and the first two are high-stakes
for a beginner to rely on), the account's copies of public tools, "work back
from what you gave" and "if prices change". Their old addresses redirect to
the nearest useful page.

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router) and React 19, TypeScript
- [Drizzle ORM](https://orm.drizzle.team) on SQLite via
  [libSQL](https://docs.turso.tech/libsql) (`file:` locally, or Turso hosted)
- Tailwind CSS 3, [Zod](https://zod.dev) 4 for validation
- [Vitest](https://vitest.dev) for unit tests, [Playwright](https://playwright.dev)
  and [axe](https://github.com/dequelabs/axe-core) for end-to-end and
  accessibility tests

## Getting started

You need Node 20.9 or newer (22 recommended; see `.nvmrc`).

```bash
npm install
npm run db:migrate     # create the database (defaults to ./mizan.db)
npm run db:seed        # optional: the demo account
npm run dev            # http://localhost:3000
```

No `.env.local` is needed to start. To change a setting, copy `.env.example` to
`.env.local`; every setting is described under [Configuration](#configuration).

Use `npm run db:migrate` for real databases. `npm run db:push` is a quick way to
prototype schema changes locally; if you used it on a database, `db:migrate`
adopts that database on its next run instead of failing. New schema: edit
`src/db/schema.ts`, then `npx drizzle-kit generate`.

### The demo account

`npm run db:seed` creates (or resets) a demo ledger with a year of holdings and
giving:

```
email:    demo@mizan.app
password: mizan1234
```

On a public server, set `DEMO_EMAIL=demo@mizan.app` too. The account then
refuses every change (so one visitor cannot lock, empty, or delete it for the
next), and the sign-in page offers **Try a demo account**, which signs
visitors in with one click for a day. Re-run the seed now and then to refresh
its dates.

### On your phone

Open `/phone` on the phone: it shows the steps for that phone's own browser,
with a picture for each. In short:

- **iPhone / iPad, Safari:** tap ••• (or, before iOS 26, the Share button in
  the bar), then *Share*, *Add to Home Screen*, *Add*.
- **Android, Chrome:** tap ⋮, then *Install and create shortcut* (*Add to Home
  screen* on older Chrome), then *Install*. Chrome may also offer its own
  install button, on `/phone` and on the dashboard.

Account pages are never cached on the device (they hold your finances);
offline, Mizan shows a notice instead. Regenerate the icons after changing `src/app/icon.svg`
with `node scripts/generate-icons.mjs`.

## How the zakat math works

A worked example, the same one the test suite asserts:

```
Assets
  Cash                 10,000
  Gold                  3,000
  Stocks (trading)      5,000
  Gross zakatable      18,000

Liabilities
  Credit card          -2,000 (deductible)
  Net zakatable        16,000

Nisab (you set the metal prices: gold 90/g, silver 1.05/g)
  Gold standard    85g  =  7,650
  Silver standard 595g  =    625   <- lower threshold, the common choice

16,000 is above both thresholds, so zakat is due.

  Lunar year:  16,000 x 2.5%     =  400.00
  Solar year:  16,000 x 2.5768%  =  412.28
```

The solar rate is `2.5% x (365.25 / 354.367)`. The lunar year is about eleven
days shorter than the solar year, so if you reckon on the Gregorian calendar the
rate is nudged up to keep the assessment fair over time.

The gap between the gold and silver thresholds (7,650 versus 625) is exactly why
Mizan shows both and lets you choose. The silver standard is lower, so more
people reach it and more reaches those in need.

## Project structure

Mizan has two halves that meet in a few deliberate places.

- **The phone side** needs no account. Public pages are static files; what a
  visitor types stays in their browser's storage, under `mizan-*` keys. One
  set of figures per person (the calculator draft) is shared by the
  calculator, the guide, the shop page, the family page and My zakat.
  Every other tool that remembers something is one entry in
  `lib/phone-features.ts`: from that entry it appears in My zakat with its
  status and dues, on the home page for someone coming back, in a saved
  copy, and in a move to a new phone. A new tool is one entry, not four
  edits.
- **The account side** (the ledger) keeps holdings, debts, giving and
  closed years in a database, and works out the year on the server.
- **Where they meet:** opening an account brings the phone's figures, zakat
  day and noted payments along (`/begin`); someone signed in can add what
  they work out on the phone to the ledger they have ("From this phone" on
  the holdings page); signed in, My zakat points to the ledger. Moving to a
  new phone without an account goes through the server only as a sealed
  copy it cannot open (`/api/move`).

```
src/
  proxy.ts             redirects, cross-site write refusal, body-size limit
  instrumentation.ts   one structured log line per server error
  db/                  schema, client, demo seed
  i18n/                languages: config, and one typed message file each;
                       app/ holds the signed-in account's words
  content/             answers, evidence, guides and good deeds, as data
  lib/
    zakat.ts           calculation engine (pure)
    calculator.ts      the shared figures: draft, parsing, lines, ledger rows
    have-kinds.ts      "What do you have?": the one list of tiles the guide,
                       setup and What I own ask with, and what each becomes
    my-zakat.ts        zakat day, payments, record, to-dos, monthly plan,
                       backup (pure)
    zakat-year.ts      which year giving on the phone is for, and when a year
                       is closed (pure)
    phone-features.ts  the registry of tools that remember something (pure)
    guide-state.ts     where someone is in the guide, and "coming back?" (pure)
    move.ts            codes and sealing for moving to a new phone
    client-store.ts    browser storage as React state, kept in step
    nisab.ts · hijri.ts · giving-window.ts · madhhab.ts
    farm.ts · family.ts · fitr.ts · missed.ts · interest.ts · fasts.ts
    price-sources.ts   parsing and sanity checks for free price feeds (pure)
    reckoning.ts       one loader for every reckoning screen
    trend.ts           what is owned across the year, from the days kept (pure)
    api.ts             route guards: signed in, writable, password re-check,
                       row limits, capped body reads
    auth.ts · session.ts · rate-limit.ts · validation.ts · site.ts
    totp.ts            authenticator codes (RFC 6238, pure)
    tidy.ts            clears what is past its time, in the daily run
    email.ts · email-content.ts · one-time-tokens.ts · ics.ts
    site-directory.ts  the Menu: every page, grouped by what a visitor wants
  app/
    page.tsx           landing (static)
    my/                My zakat: the visitor's whole year, on the phone
    calculator/ guide/ who-can-receive/ what-counts/ missed-years/
    ask/ sources/ poster/ worksheet/ zakat-al-fitr/ nisab/ phone/
                       translated public pages; [locale]/ holds the other
                       seven languages
    shop/ family/ farm/ interest/ give/ ramadan/ sadaqah/ quiz/ fasts/ debts/
                       the free tools, translated the same way
    independence/ donate/
                       translated too; inside the app's frame when signed in
    guides/            zakat on gold, savings, shares, crypto, pensions, property
    privacy/ terms/ method/   in English; inside the app's frame when signed in
    (auth)/            sign in, register, forgot
    reset/             new password from an emailed link
    (setup)/begin/     setup wizard, which brings the phone's figures along
    (app)/             balance, ledger, year, give, statement, tools, settings
    api/               JSON routes; account routes are scoped to the
                       signed-in user, move/ and metals/ need no account
  components/          app components; home/, own/, give/ and year/ hold the
                       parts of the account's main pages, public/ those of
                       the public ones
drizzle/               SQL migrations (0000…0020)
e2e/                   Playwright: yearly cycle, public pages, languages,
                       tools, navigation, My zakat, What I own, giving,
                       amounts, email, two-step sign-in, accessibility
```

## Configuration

All optional. Locally, put them in `.env.local`; on Vercel, in the project's
environment variables; with Docker, in `.env` next to `docker-compose.yml`.
Those marked "Build time" are written into the static pages, so a change
needs a new build (`npm run docker:up` makes one). A new setting goes in this
list, `.env.example` and `docker-compose.yml`, and one marked so in the
`Dockerfile` too; a test checks that it does.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | `file:mizan.db` (default) or `libsql://…` for Turso |
| `DATABASE_AUTH_TOKEN` | Turso token (ignored for `file:` URLs) |
| `APP_URL` | Public address, e.g. `https://mizan.example`. Used for canonical links, social cards, the sitemap, and calendar-feed links. Build time, for the static pages; Vercel falls back to its production domain. |
| `OPERATOR_NAME` | Who runs this copy, shown in the privacy policy and terms. Set it before going public. |
| `CONTACT_EMAIL` | Where to write to them, shown there too and on the sources page. Set it before going public. Build time. |
| `ADMIN_EMAIL` | Comma-separated emails that can open `/admin/users` (sign-up counts; never ledger contents) and `/admin/feedback` (answers to “Was this easy?” and how many reached each step). The address must be confirmed (by the emailed link, or by signing in with Google) wherever email or Google sign-in is on; until it is, the admin pages offer to send the link. With neither on, the address alone counts. |
| `DEMO_EMAIL` | Makes that account the read-only, one-click demo. |
| `NEIGHBOURS` | Mizan Neighbours. Off unless set, and off hides all of it, the mosque desk at `/partner` included. `demo` shows a made-up example mosque with made-up needs at `/neighbours` (hidden from the Menu and from search), to show partners how it works; the demo account can open its desk. `on` lists real partners, added on `/admin/partners`, and puts “Help a family near you” in the Menu, the guide's answer, My zakat and Give. Build time, like `APP_URL`. |
| `REVIEWED_BY`, `REVIEWED_ON` | Once a named scholar has really reviewed the rulings: their name and the date (YYYY-MM-DD), shown on the sources page. Until then it says plainly that no one has. Build time. |
| `GRADES_REVIEWED_BY`, `GRADES_REVIEWED_ON` | Once a named scholar has checked how strong each piece of evidence is: their name and the date. Until then no grade is shown (no Strong, Sound or Maybe, no "weak" or "sahih" on a hadith); each answer shows its sources only. Build time. |
| `DONATE_URL` | Where gifts to keep Mizan going are taken (your own page, LaunchGood, Donorbox), as an `https` link. Turns on `/donate` (in every language, read at request time), which frames them as sadaqah jariyah and says plainly they are not zakat, and its footer link. Leave it unset until there is an entity or a fiscal sponsor to take them. Build time, for the footer. |
| `ANDROID_PACKAGE`, `ANDROID_CERT_SHA256` | The Play Store app's package name and its signing key's SHA-256 fingerprint (from the Play Console; comma-separated for more than one). Served at `/.well-known/assetlinks.json`, which lets the app open the site full-screen. Unset, that address is a 404. |
| `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` | Turns on cookieless [Plausible](https://plausible.io) analytics for public pages only, with `Signup`, `Demo`, and `Calculated` events. Build time. |
| `NEXT_PUBLIC_PLAUSIBLE_SRC` | Script URL for a self-hosted Plausible (defaults to plausible.io, manual mode). Build time. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Turn on "Continue with Google" on sign-in and sign-up. From an OAuth client of type "Web application" in Google Cloud Console, with `{APP_URL}/api/auth/google/callback` as its authorised redirect URI. Off unless both are set. |
| `EMAIL_FROM` | Sender for optional email, e.g. `Mizan <hello@mizan.example>`. Email is on only when this, `APP_URL`, and a sender below are set. |
| `RESEND_API_KEY` | Sends through [Resend](https://resend.com)'s HTTP API. |
| `EMAIL_OUTBOX_FILE` | Development: append each message to this file as JSON instead of sending it. |
| `CRON_SECRET` | Protects the daily run, `GET /api/cron/reminders`, which sends the email reminders and, with or without email, clears what the privacy page says is gone within a day (phone copies never collected, counts of attempts per network). Vercel Cron sends it (see `vercel.json`); elsewhere, call it once a day with `Authorization: Bearer <secret>`. |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Turn on reminders that pop up on a phone: a week before Ramadan and on the zakat day, in the phone's language. Make a pair with `node scripts/vapid-keys.cjs`. Off unless both are set; without them, every "Remind me" button gives a calendar file as before. No account is needed: a phone's push address, language, time zone and Hijri day are kept, never a name or an amount. |
| `VAPID_SUBJECT` | Who push services can contact about these messages, a `mailto:` or `https:` address (default: the site). |
| `PUSH_OUTBOX_FILE` | Development: append each phone reminder to this file as JSON instead of sending it. |
| `CRON_SECRET` (again) | Also protects `GET /api/cron/push`, which sends phone reminders. Vercel Cron calls it at 06:17 and 18:17 UTC; a phone only gets one between 8 am and 9 pm on its own clock, so the two runs cover every time zone. |
| `PORT` | Host port for Docker Compose (default 3080). |

## Security

- Every API route resolves the signed-in user on the server and scopes its query
  to that user's rows; updates and deletes match on both the record id and the
  owner id. Every write passes one guard that also refuses the read-only demo.
- Passwords are bcrypt-hashed (cost 12); sessions are random tokens stored only
  as SHA-256 hashes, in HttpOnly SameSite=Lax cookies.
- Ten wrong passwords lock an account for 15 minutes. Re-entering the password
  to change it, make a recovery code, or delete the account counts toward the
  same lock, so a stolen session cannot be used to guess it. Unknown emails take
  as long to reject as wrong passwords. Sign-up, sign-in, recovery, and the demo
  have per-network limits.
- Writes from another site are refused (`Sec-Fetch-Site`); request bodies are
  size-capped before they are read; each account has row limits. Pages ship a
  Content-Security-Policy, HSTS, and frame denial.
- Two-step sign-in (TOTP): after a right password the browser gets a
  five-minute ticket, not a session. Wrong codes share the password lockout,
  and a right password alone does not reset it. Each code's time step is
  claimed once, atomically, so codes cannot be replayed. A recovery code turns
  two-step off (for a lost phone); an emailed reset never skips it.
- Continue with Google (optional): OpenID Connect with the code flow, PKCE,
  state and nonce held in a ten-minute httpOnly cookie. The ID token comes
  straight from Google's token endpoint; its issuer, audience, expiry, nonce
  and confirmed email are checked. An existing account with the same email is
  linked if it confirmed that address. If it never did, whoever made it never
  showed the address was theirs, so the Google sign-in takes the account over:
  its password, recovery code, sessions, emailed links and calendar link stop
  working, and Settings says so. (Otherwise someone who signed up first with
  another person's email would keep a way in after that person used Google.)
  Such an account with two-step sign-in asks for its code instead and changes
  nothing. One linked before 2 December 2026, when linking left the old
  password working, is taken over the same way the next time it signs in with
  Google. One already linked to another Google account, or the demo, is
  refused. Google stands in for the password, never for two-step sign-in.
  Accounts made with Google have no password; their sensitive changes need a
  sign-in from the last ten minutes instead.
- Optional email: links are built from `APP_URL`, never the request's Host
  header. Reset links go only to confirmed addresses, last 30 minutes, work
  once, and are revoked by any password change. A reset request looks the same
  whether or not the address has an account: the lookup and send run after the
  response.
- All input is validated with Zod. Backup restores are validated and applied in
  one transaction, so a bad file never leaves you half-restored.
- Server errors are logged as one JSON line with the error digest the user sees,
  never with request bodies.

**Self-hosting behind a proxy.** Per-network limits read the client address
from `X-Forwarded-For`. Vercel sets it. If you expose the Node server yourself,
put it behind a reverse proxy that **overwrites** that header with the real
client address, or a client can claim any address and spread its attempts (the
per-account lock still holds). With Caddy:

```
mizan.example {
  reverse_proxy localhost:3080 {
    header_up X-Forwarded-For {remote_host}
  }
}
```

## Testing

```bash
npm run lint && npm run typecheck && npm test   # 793 unit tests
npm run build && npm run test:e2e               # Playwright, needs Chromium
```

Unit tests cover the zakat engine, nisab, Hijri conversion (every day for a
century round-trips), hawl and payment windows across a roll, cent rounding,
CSV import,
metal by weight, the calculator (including amounts typed with a decimal comma
or Arabic-Indic digits), price-feed parsing, input validation, every language's
messages against English (placeholders, no gaps), authenticator codes against
the RFC 4226 and 6238 vectors, reading Google sign-in tokens, and reminder
timing.

End-to-end tests run the production build on a phone and a desktop: a full
zakat year, the calculator carried into a new account, the read-only demo,
legal and search files, Arabic right to left with Arabic-Indic input, every
language and hreflang, the nisab pages into the calculator, amounts typed the
way each language writes them, the free tools and guides, email confirmation,
reminders and reset links (through a file outbox), two-step sign-in end to
end, and an axe audit of 70 pages against WCAG 2.1 AA in light and dark.

### Mizan Neighbours

Needs near you, each checked in person by a mosque or community group you
can visit. A visitor chooses a need, promises an amount, and pays the
mosque directly with a code as the reference; the mosque marks it received
and passes it on, and the visitor's phone shows that it arrived (and, for
zakat needs, can count it as zakat given in My zakat). Mizan never holds
money and never names a family.

The safeguards are built in, not left to good intentions:

- **Who checked it** is on every need. Mizan does not check needs; the
  partner does, and its scholar decides whether zakat may go to each one.
- **Two people** by default: a need written by one member is listed by
  another, and a change to a listed need sends it back for a check.
- **Nothing that points to a family**: text with phone numbers, emails,
  links or handles is refused, and the form asks for what is needed, not who.
- **No overfunding**: no more can be promised than is still needed; a
  promise holds its place for 7 days, then lapses and frees the room.
- **Reports**: anyone can report a need; three open reports take it off the
  list until the partner looks.
- **Time limits**: needs end after 7 to 90 days unless given more time.
- **Little kept about givers**: a name and email only if offered, seen only
  by the partner, and cleared 60 days after the promise is settled.
- **A record**: every action on a need is logged with who did it.

Givers can send the promise and its code to their own WhatsApp, and see
how many days are left to pay. Each morning (with the reminder run) a desk
with something waiting gets one email: payments on the way, promises that
lapsed, reports, needs to check, needs ending within three days. The desk
downloads everything received as CSV for the mosque's own accounts.

Partners use an ordinary Mizan account and a desk at `/partner` (no zakat
setup needed). Each has a public page with what it has met and passed on
this year, a printable poster with a QR code, and `/neighbours/for-mosques`
sets out what a partner agrees to. Turn it on with `NEIGHBOURS`.

### The Android app (Play Store)

The app is the installable site wrapped as a Trusted Web Activity: no second
codebase, and every change to the site reaches the app at once. It needs the
site on its final domain first, since the app is tied to it.

1. With `APP_URL` set to the domain, generate the Android project:
   `npx @bubblewrap/cli init --manifest https://YOUR_DOMAIN/manifest.webmanifest`,
   then `npx @bubblewrap/cli build` for the `.aab` bundle.
2. In the Play Console (a one-time US$25 developer account), create the app,
   turn on Play App Signing, and upload the bundle to a closed testing track.
3. Copy the app signing key's SHA-256 fingerprint (Setup, App signing) into
   `ANDROID_CERT_SHA256`, and the package name into `ANDROID_PACKAGE`.
   Redeploy, then check that `https://YOUR_DOMAIN/.well-known/assetlinks.json`
   lists them: until it does, the app shows a browser bar.
4. Promote the release to production when testers are happy.

### Testing with people

At the end of the guide's answer, and on Home in an account, Mizan asks
“Was this easy?” once: two faces to tap, then a line if the person wants to
say more. Set `ADMIN_EMAIL` to your own address, sign in, confirm the
address (the page sends the link), and open `/admin/feedback` to read the answers, and to see how many people reached
each step: the home page, a number typed there, the guide, its answer, a
reminder, an account, its setup. The counts are one number per step per day,
with nothing about who.

CI (`.github/workflows/ci.yml`) runs all of that on every push to `master` and
every pull request, plus a runtime dependency audit, a fresh migration, a
schema-drift check, and a Docker build that must boot and answer its health
check.

A second workflow (`.github/workflows/monitor.yml`) checks the live site every
two hours: the health check, live gold and silver prices in USD, PKR and EUR,
and that `/nisab/pkr` shows figures. GitHub emails the repository owner when a
run fails. Set the repository variable `PRODUCTION_URL` to your domain.

## Production

### Free public hosting (Vercel + Turso)

Mizan needs somewhere for the database to live. The $0 path is
[Turso](https://turso.tech)'s free plan (hosted SQLite) for the database and
Vercel's Hobby plan for the app. Both are ongoing free tiers with usage caps,
not trials that suspend the app.

```bash
# With a Turso database URL and token in .env.local:
npm run db:migrate
npx vercel --prod
```

In the Vercel project, set `DATABASE_URL`, `DATABASE_AUTH_TOKEN`, `APP_URL`,
`OPERATOR_NAME`, and `CONTACT_EMAIL` (and optionally `ADMIN_EMAIL`,
`DEMO_EMAIL`, `NEXT_PUBLIC_PLAUSIBLE_DOMAIN`). `vercel.json` runs migrations
before each build. To seed the demo there, run the seed locally against the
same database:

```bash
DATABASE_URL=libsql://… DATABASE_AUTH_TOKEN=… DEMO_EMAIL=demo@mizan.app npm run db:seed
```

Back the database up regularly (for example `turso db shell <db> .dump > backup.sql`)
and point an uptime monitor at `/api/health`.

### Docker (your own machine or server)

```bash
cp .env.example .env   # set APP_URL, OPERATOR_NAME, CONTACT_EMAIL, …
npm run docker:up      # builds with your APP_URL, then serves http://localhost:3080
```

```bash
npm run docker:logs
npm run docker:down
```

The SQLite file lives on the `mizan-data` volume; migrations run on every start.
Put a reverse proxy in front for HTTPS (see the Caddy example above).

### Without Docker

```bash
npm ci
npm run build
npm run db:migrate
npm start              # serves the standalone build on $PORT (default 3000)
```

Set `DATABASE_URL` to a durable location (`file:/path/mizan.db` or a Turso URL).

### Fly.io

> Not recommended. New accounts get a short free trial, then the app suspends
> unless you pay — the expiry trap this project was built to avoid.

## A note on accuracy

The fiqh encoded here reflects mainstream positions, but it is deliberately
explicit about where scholars differ (the gold versus silver standard, worn
jewellery, long-term equities, pensions, and the treatment of debt). Treat the
numbers as a careful estimate to help you plan and act, not as a ruling. For
anything consequential, ask someone qualified.

## License

Mizan is free software under the [GNU Affero General Public License v3.0](LICENSE)
(`AGPL-3.0-only`). You may use, study, change, and self-host it. If you run a
modified version for other people over a network, you must offer them its
source code under the same license.
