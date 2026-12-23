// The English text of the public pages, and the shape every translation
// must match (see ./index.ts). Placeholders like {amount} are filled with
// `fmt` from ../config.

import type { Counted } from "../config";

const en = {
  common: {
    nav: {
      start: "Start here",
      calculator: "Calculator",
      nisab: "Nisab today",
      method: "Method",
      signIn: "Sign in",
      openLedger: "Make an account",
      yourLedger: "My account",
    },
    footer: {
      ramadan: "Ramadan giving",
      disclaimer:
        "A personal estimation aid, not a substitute for scholarly guidance. For your situation, consult a qualified person of knowledge.",
      calculator: "Zakat calculator",
      nisab: "Nisab today",
      toolsHeading: "Free tools",
      aboutHeading: "About",
      inheritance: "Inheritance calculator",
      fitr: "Zakat al-Fitr",
      stocks: "Halal stock screen",
      qurbani: "Qurbani shares",
      guides: "Zakat guides",
      method: "How the numbers are made",
      trust: "What is verified",
      privacy: "Privacy",
      terms: "Terms",
      independence: "No ads, no data sold",
      donate: "Help keep Mizan free",
      languages: "Read Mizan in",
    },
    /** Appended to links that lead to pages only in English. */
    inEnglish: "",
    share: { button: "Share", whatsapp: "WhatsApp", copy: "Copy link", copied: "Link copied" },
    shareAnswer: "Share this answer",
    /** The header's language menu. */
    language: "Language",
    /** Offered, in this language, to visitors whose browser prefers it. */
    readHere: "Read this page in English",
    notNow: "Not now",
    /** A free tool's questions and what to do next, under the tool. */
    questions: "Questions",
    whatNext: "What next?",
    /** Reminders that pop up on the phone, with a calendar file where they cannot. */
    reminders: {
      on: "Reminder is on",
      phoneDay: "Your phone will remind you on {date}.",
      phoneRamadan: "Your phone will remind you a week before Ramadan.",
      blocked: "Your phone blocks reminders from Mizan. You can allow them in its settings.",
      installFirst: "For a reminder that pops up, put Mizan on your phone.",
      stop: "Stop",
      stopped: "Reminders on this phone are off.",
      /** On Android, where Google Calendar cannot open a calendar file: its own link first, the file second. */
      google: "Add to Google Calendar",
      file: "Or download the calendar file",
    },
    /** A microphone in an amount box: say the amount instead of typing it. */
    voice: {
      speak: "Say the amount",
      listening: "Listening… say the amount",
      heard: "Heard “{text}”",
      notHeard: "No amount heard. Try again, or type it.",
      blocked: "The microphone is off for Mizan. You can allow it in your phone’s settings.",
    },
    /** Read the text aloud with the device's own voice. */
    listen: "Listen",
    stopListening: "Stop",
    largerText: "Larger text",
    /** The menu at the top of every page, by what people want to do. */
    menu: {
      open: "Menu",
      close: "Close the menu",
      work: "Work out my zakat",
      give: "Give it",
      learn: "Learn",
      tools: "More tools",
    },
    /** For someone coming back to something they started. */
    resume: { title: "Pick up where you left off", continue: "Continue" },
    /** A two-tap question at the end of a task, for making Mizan easier. */
    easy: {
      question: "Was this easy?",
      yes: "Yes",
      no: "Not really",
      askYes: "Thank you. Anything to add? You can skip this.",
      askNo: "Sorry about that. What was hard?",
      send: "Send",
      thanks: "Thank you. It helps make Mizan easier for everyone.",
    },
    /** "Report a problem", from the Menu on every page. */
    report: {
      nav: "Report a problem",
      title: "Report a problem",
      lede: "Tell us what went wrong, in your own words. We read every one.",
      kind: "What kind of problem?",
      kinds: { wrong: "An answer looks wrong", broken: "Something does not work", hard: "It is hard to understand", other: "Something else" },
      what: "What happened?",
      where: "Which page? (filled in for you)",
      contact: "Email or phone, if you want a reply (optional)",
      privacy: "Do not write your amounts, passwords or bank details here.",
      send: "Send",
      thanks: "Thank you. We will look at it.",
      error: "That did not go through. Please try again.",
    },
  },

  landing: {
    metaTitle: "Mizan: free zakat calculator and ledger",
    metaDescription:
      "A free, private zakat calculator and ledger. Weigh your wealth against nisab, track the hawl on the Hijri calendar, record zakat and sadaqah, and close each year with a clear statement.",
    eyebrow: "الميزان · the balance",
    newHere: "New to zakat? Start here",
    newHereHint: "Plain words and three quick questions. No sign-up.",
    chooseTitle: "What would you like to do?",
    choose: {
      start: "Find out if I have to pay",
      guide: "Work out my zakat, step by step",
      counts: "Check what counts",
      who: "Check who can receive it",
      fitr: "Zakat al-Fitr for my family",
      nisab: "See today’s nisab",
      missed: "Catch up on years I missed",
      ask: "Ask a question",
    },
    title: "Zakat, worked out with care.",
    lede: "A free, private zakat calculator and ledger. Weigh what you hold against nisab with live metal prices, keep your hawl on the Hijri calendar, and close each year with a figure you can trust.",
    ctaCalculate: "Calculate your zakat",
    ctaLedger: "Make a free account",
    /** The home page's heading: the question people arrive with. */
    question: "How much zakat do I owe?",
    start: {
      button: "Start: work out my zakat",
      time: "About 3 minutes. One question at a time.",
      /** One quiet line under Start: what it costs, and where the figures stay. */
      privacy: "Free, no sign-up. What you type stays on your phone.",
      other: "Other questions",
    },
    /** The home page for someone coming back (WelcomeBack). */
    back: {
      welcome: "Welcome back",
      stopped: "You stopped at step {n} of {total}.",
      carryOn: "Carry on",
      see: "See my answer",
      saved: "Your figures are saved.",
      day: "Your zakat day: {day}. Next: {date}.",
      fresh: "Not you? Start again",
      given: "Given {amount}",
    },
    quick: {
      label: "Your savings, cash and gold, all together",
      nisab: "Zakat starts at {nisab}, today’s minimum (nisab).",
      below: "No zakat to pay: you are below today’s minimum of {nisab}.",
      due: "Your zakat: about {zakat}",
      dueHint: "2.5% of {amount}, once you have had it for a year.",
      exact: "Get the exact answer, step by step",
      currency: "Money",
    },
    trustLine: "Free · No ads · No bank linking",
    /** "Watch how": the guide playing itself, about thirty seconds, with a caption for each part. */
    watch: {
      open: "Watch how it works",
      length: "30 seconds",
      title: "How it works",
      captions: [
        "Tap what you have: cash, money in the bank, gold.",
        "Type how much of each. A round guess is fine.",
        "Tap “{next}” after each one, then “{see}”.",
        "Your answer: 2.5% of what you have, if it is more than the nisab.",
      ],
      pause: "Pause",
      play: "Play",
      replay: "Watch again",
      close: "Close",
      start: "Start now",
    },
    sample: {
      aria: "An example zakat result",
      due: "Zakat due",
      summary: "2.5% of {net}, above the silver nisab",
      cash: "Cash and bank",
      gold: "Gold, 40 g at 22k",
      funds: "Long-term funds, 25% of {amount}",
      debts: "Debts due now",
      caption: "Example figures.",
    },
    featuresEyebrow: "The whole zakat year",
    featuresTitle: "More than a one-off sum",
    featuresLede:
      "Most calculators forget you the moment you close the tab. Mizan keeps the year: when your hawl began, what you hold, what you have given, and what is still due.",
    features: [
      {
        title: "Live nisab",
        body: "Today’s gold and silver prices in your currency, with both standards side by side. You choose which applies.",
      },
      {
        title: "Your hawl, on the Hijri calendar",
        body: "Count the lunar year from the day your wealth crossed nisab, on the tabular or Umm al-Qura calendar, with a reminder in your own calendar app.",
      },
      {
        title: "An account that knows zakat",
        body: "Cash, gold and silver by weight and karat, shares, crypto, business stock, money owed to you, and holdings in other currencies.",
      },
      {
        title: "What you have given",
        body: "Zakat, Zakat al-Fitr, and interest given away, with the eight asnaf. See what is paid and what is still owed this cycle.",
      },
      {
        title: "Close the year with care",
        body: "Freeze the year’s figures, print a statement, start the next hawl, and leave a letter for next year’s self.",
      },
      {
        title: "On your phone",
        body: "Install it from the browser like an app. Light and dark, readable by everyone, and no app store needed.",
      },
    ],
    honestEyebrow: "Honest about differences",
    honestTitle: "Your school, your choices",
    honestBody:
      "Where scholars differ (the gold or silver nisab, jewellery you wear, long-term shares, pensions, debts), Mizan shows the difference and lets you choose, instead of deciding for you. It is an estimation aid, not a fatwa, and says so.",
    privateEyebrow: "Private by design",
    privateTitle: "Your wealth stays yours",
    privateItems: [
      "No advertising, no selling data, no bank logins.",
      "The calculator runs in your browser and saves nothing on a server.",
      "Passwords are hashed; one cookie keeps you signed in.",
      "Download everything, or delete your account, whenever you like.",
    ],
    privacyLink: "Privacy policy",
    questionsTitle: "Common questions",
    moreQuestions: "More questions",
    finalTitle: "Know what you owe before Ramadan ends.",
  },

  calculatorPage: {
    metaTitle: "Zakat calculator — free, private, no sign-up",
    metaDescription:
      "Work out your zakat in minutes with live gold and silver prices. Gold or silver nisab, jewellery by school, shares, crypto, and debts. Free, private, and nothing you type is stored on a server.",
    eyebrow: "Zakat calculator",
    title: "What do you owe this year?",
    lede: "Enter what you own and owe today. Mizan weighs it against nisab with live metal prices and gives you a figure in minutes. Free, no account, and nothing you type leaves your browser.",
    howTitle: "How the calculation works",
    how: [
      {
        title: "1. Add up",
        body: "Each holding is counted at today’s value. Long-term shares and pensions count only the share you set; worn jewellery follows the school you choose.",
      },
      {
        title: "2. Take off",
        body: "Debts due now are subtracted. What remains is your net zakatable wealth.",
      },
      {
        title: "3. Weigh",
        body: "If it meets nisab, zakat is 2.5% for a lunar year. Below nisab, nothing is due.",
      },
    ],
    faqTitle: "Questions people ask",
    /** {method} links to the method page; {trust}, to where the rules come from (`sources.nav`). */
    faqFooter: "The arithmetic is open: {method} and {trust}. For your situation, ask a qualified person of knowledge.",
    appName: "Mizan zakat calculator",
  },

  calc: {
    step: "Step {n}",
    yourCurrency: "Your currency",
    currencyHint: "The money you count in. Amounts and today’s prices follow it.",
    pricesLine: "Gold {gold} a gram · Silver {silver} a gram",
    /** For currencies where people weigh gold in tola (11.66 g). */
    tolaLine: "Gold {gold} a tola · Silver {silver} a tola",
    /** Where nisab is the tola weights (rupees and taka): what they are, and why. */
    tolaNisab:
      "In Pakistan, India and Bangladesh nisab is reckoned by the tola: 52.5 tola of silver ({silver} g) and 7.5 tola of gold ({gold} g), as mosques there announce it. Mizan uses these weights for rupees and taka.",
    usingOwnPrices: "Using the prices you entered.",
    enterOwnPrices: "Enter prices yourself",
    moreKinds: "More kinds of wealth",
    moreKindsHint: "Shares, crypto, business stock, money owed to you, pensions, and more.",
    accountsTitle: "Retirement and registered accounts",
    accountsNote:
      "Each is counted the way you choose, with the views behind each choice. If you put an account here, leave it out of the pension line above.",
    /**
     * The lines for registered accounts (src/lib/accounts.ts). Each account's
     * own name (RRSP, 401(k), SIPP…) stays as it is in every language; the
     * English names must match the code's, which a test checks.
     */
    accounts: {
      kinds: {
        rrsp: {
          label: "RRSP or RRIF (REER, FERR)",
          hint: "Retirement savings you can withdraw, with tax taken off.",
          costHint:
            "Withholding tax is 10% to 30%, more in Quebec, and your year-end tax may be more. Use your own rate if you know it.",
        },
        tfsa: {
          label: "TFSA (CELI)",
          hint: "You can take it out tax-free at any time, so it counts like your other savings.",
        },
        resp: {
          label: "RESP (REEE)",
          hint: "Your own contributions can come back to you. The government grants and the growth are for the child’s education.",
        },
        k401: {
          label: "401(k) or 403(b)",
          hint: "A workplace plan. Taken out before 59½, most of it carries a 10% penalty as well as income tax.",
          costHint: "The 10% early-withdrawal penalty plus your income tax rate: 32% assumes 22% tax. After 59½, just your tax.",
        },
        ira: {
          label: "Traditional IRA",
          hint: "Taken out before 59½, it carries a 10% penalty as well as income tax.",
          costHint: "The 10% early-withdrawal penalty plus your income tax rate: 32% assumes 22% tax. After 59½, just your tax.",
        },
        roth: {
          label: "Roth IRA",
          hint: "What you put in can be taken out at any time without tax or penalty; the earnings cannot, before 59½.",
          costHint: "What taking the earnings out early would cost: the 10% penalty, plus tax if it applies to you.",
        },
        workplace: {
          label: "Workplace pension",
          hint: "A defined-contribution pension. Most cannot be drawn before 55 (57 from 2028).",
        },
        sipp: {
          label: "SIPP or personal pension",
          hint: "Most cannot be drawn before 55 (57 from 2028).",
        },
      },
      /** The ways of counting an account, in its "Count it as" list. */
      methods: {
        accessible: "What you could take out today, after tax and penalty",
        full: "The whole balance",
        locked: "Nothing until you can draw it",
        fund: "The fund’s cash, and its shares as you count shares",
        contributions: "What you put in",
      },
      countAs: "Count it as",
      paidIn: "What you put in yourself",
      lost: "Lost on taking it out today",
      /** A Roth IRA counted by what was put in: only its earnings cost anything to take out. */
      lostEarnings: "Lost on taking the earnings out today",
      cash: "Share of the fund in cash and bonds",
      cashHint:
        "Your provider’s fund factsheet gives the mix. The rest is counted at the share you set for long-term shares.",
      differ: "Where scholars differ, and sources",
      /** The views, once per country, by currency. */
      views: {
        CAD: [
          "A common view counts an RRSP at what you would have after the withdrawal tax. Some count the whole balance; some count nothing until you withdraw it.",
          "A TFSA can be emptied tax-free at any time, so it counts like your savings.",
          "In an RESP, what you put in is yours to take back; the grants and growth are meant for the child.",
          "Only registered charities can give a tax receipt for zakat, and a gift directed to a named family generally cannot be receipted.",
        ],
        USD: [
          "Views on 401(k)s and IRAs range from the whole balance to the accessible value: the balance less the 10% early-withdrawal penalty and income tax. Some count nothing until 59½.",
          "In a Roth IRA, what you put in can be taken out freely, so it is counted in full; the earnings are counted as you could take them out.",
        ],
        GBP: [
          "Most pensions cannot be drawn before 55 (57 from 2028), and many scholars say no zakat is due on them until they can.",
          "The National Zakat Foundation counts the zakatable share of the fund from how it is invested: its cash in full, and its shares at their zakatable share.",
        ],
      },
      /** Where the views come from: who wrote it, and on what. The pages themselves are in English. */
      sources: {
        CAD: ["lifemoney.ca on zakat on RRSPs and TFSAs", "Canada Revenue Agency on gifts and receipts"],
        USD: [
          "AMJA, fatwa on zakat and the 401(k) retirement plan",
          "Zakat Foundation of America on 401(k) plans and IRAs",
          "HalalWallet on zakat on 401(k), IRA and Roth (2026)",
        ],
        GBP: ["National Zakat Foundation, zakat calculator", "Islamic Finance Guru on zakat on pensions and SIPPs"],
      },
      sourcesTitle: "Sources:",
      unreviewed: "No scholar has reviewed these lines yet. Ask one you trust about your own account.",
    },
    optionsTitle: "How zakat is counted",
    optionsHint:
      "Already set to the most common choices. Change them only if you follow a different view.",
    nextTitle: "What to do now",
    nextSteps: [
      "Give it to people in need, yourself or through a mosque or charity you trust.",
      "Pay it soon. Once zakat is due, it should not be delayed.",
      "Note today’s date. In one Islamic year, on the same date, work it out again.",
    ],
    belowNext:
      "You can still give sadaqah, charity by choice, at any time. Check again if your savings grow.",
    guideLink: "Prefer one question at a time? Go step by step",
    givenTitle: "Given so far",
    givenHint: "If you give your zakat in parts, note what you have given. It stays on this device.",
    /** Opens the "given so far" box; it stays folded until something is noted. */
    givenFold: "Giving it in parts?",
    stillToGive: "Still to give: {amount}",
    allGiven: "All given. May Allah accept it from you.",
    /** Under the prayer for acceptance (2:127), shown in Arabic once all is given. */
    acceptDua: "“Our Lord, accept this from us. You are the All-Hearing, the All-Knowing.” (Quran 2:127)",
    difference: "What’s the difference?",
    basisDifference:
      "Zakat is counted by the Islamic (lunar) year, about 354 days. If you pay on the same Gregorian date each year instead, your year is about 11 days longer, so the rate goes up slightly, to 2.577%, to make up for it.",
    pricesTitle: "Today’s prices",
    pricesLede:
      "Nisab is set by the price of gold or silver. Filled in from a free public source when it answers; check it against your local market.",
    currency: "Currency",
    goldPerGram: "Gold, per gram",
    silverPerGram: "Silver, per gram",
    fetching: "Fetching today’s prices…",
    pricesUnavailable: "Live prices are unavailable. Enter today’s prices per gram.",
    livePricesFrom: "Live prices from {source}, {when}.",
    pricesFetched: "Prices fetched {when}.",
    refreshPrices: "Refresh prices",
    fetchPrices: "Fetch live prices",
    nisabStandard: "Nisab standard",
    silverTitle: "Silver · {grams} g",
    silverDetailWithValue: "{amount} — the lower threshold, so more people give",
    silverDetail: "The lower threshold, so more people give",
    goldTitle: "Gold · {grams} g",
    goldDetail: "The higher threshold",
    ownTitle: "What you own",
    ownLede:
      "Today’s value of what you have held for a lunar year. Leave blank what does not apply. Your home, car, and things you use are not counted.",
    oweTitle: "What you owe now",
    oweLede:
      "Bills, rent, credit cards, and loan instalments due now are taken off. A long mortgage is not deducted in full; scholars differ on the rest.",
    debtsDueNow: "Debts due now",
    yearBasis: "Year you count by",
    lunarTitle: "Lunar (Hijri) year · 2.5%",
    lunarDetail: "The year zakat is reckoned by.",
    solarTitle: "Solar year · 2.577%",
    solarDetail: "If you pay on a Gregorian date, adjusted for the longer year.",
    resultLabel: "Your zakat",
    needsSilverPrice: "Enter today’s silver price to compare against nisab.",
    needsGoldPrice: "Enter today’s gold price to compare against nisab.",
    enterHoldings: "Enter what you own to see what is due.",
    dueSummarySilver: "{rate} of {net}, which is at or above the silver nisab.",
    dueSummaryGold: "{rate} of {net}, which is at or above the gold nisab.",
    noneDue: "No zakat due",
    belowSummarySilver: "{net} is {gap} below the silver nisab of {nisab}.",
    belowSummaryGold: "{net} is {gap} below the gold nisab of {nisab}.",
    shareOf: "{share} of {amount}",
    netWealth: "What counts",
    nisabSilver: "Nisab (silver)",
    nisabGold: "Nisab (gold)",
    /** Over the balance line: whether what counts reaches the nisab. */
    balanceAbove: "Above the nisab",
    balanceBelow: "Below the nisab: no zakat due yet",
    /** Under the zakat on the answer: what it is 2.5% of. */
    rateOf: "{rate} of {net}",
    weightPriceMissing: "Something is entered by weight, but its price per gram is missing.",
    hawlNote:
      "Zakat is due on wealth that stayed at or above nisab for a full lunar year (the hawl). This is an estimate, not a ruling.",
    print: "Print or save PDF",
    clear: "Clear",
    clearConfirm: "Clear everything you entered?",
    keepTitle: "Keep this, and get a reminder",
    keepBody:
      "A free account counts your hawl on the Hijri calendar, tells you when zakat falls due, records what you give, and closes each year with a statement. These figures come with you.",
    keepNote: "",
    share: "Share the calculator",
    shareText: "A free, private zakat calculator with today’s gold and silver prices. No sign-up.",
    keepCta: "Make a free account",
    keepMineTitle: "Add these to my account",
    keepMineBody:
      "You are signed in. Your account shows these figures above what it already holds, so you choose what to add.",
    keepMineCta: "Add to my account",
    barDue: "Zakat due",
    barBelow: "Below nisab",
    byValue: "Enter a value instead",
    byWeight: "Enter by weight instead",
    jewelleryQuestion: "Count jewellery you wear?",
    jewelleryNo: "Not counted (Maliki, Shafi‘i, Hanbali)",
    jewelleryYes: "Counted (Hanafi)",
    grams: "{label}, grams",
    gramUnit: "g",
    tolaUnit: "tola",
    tolaLabel: "{label}, tola",
    weighIn: "Weigh in",
    unitGrams: "Grams",
    unitTola: "Tola",
    purity: "{label}, purity",
    countedShare: "Counted share",
    karat: "{k}k ({fineness})",
    foreign: {
      title: "Money in another currency",
      body: "Savings or cash you keep in another country or currency. It counts like your other money, at today's exchange rate.",
      add: "Add money in another currency",
      currency: "Currency",
      amount: "Amount",
      rate: "Rate: 1 {from} = ? {to}",
      rateHint: "Filled in with today's rate where it can be. Change it if your bank gives a different one.",
      remove: "Remove",
      failed: "Today's rate could not be loaded. Type the rate yourself.",
    },
    fineSilver: "Fine (999)",
    sterling: "Sterling (925)",
    fields: {
      cash: { label: "Cash in hand", hint: "Notes and coins at home or in your wallet." },
      bank: {
        label: "Money in the bank",
        hint: "Current, savings and deposit accounts. Leave out interest earned: give it away separately.",
      },
      gold: {
        label: "Gold you keep as savings",
        hint: "Coins, bars, and gold bought as an investment.",
      },
      silver: {
        label: "Silver you keep as savings",
        hint: "Coins, bars, and silver bought as an investment.",
      },
      jewellery: {
        label: "Gold jewellery you wear",
        hint: "Counted or not according to the choice below. Not sure? Counting it is the cautious choice.",
      },
      trading: {
        label: "Shares and funds you trade",
        hint: "Bought to sell on: counted at today’s market value.",
      },
      crypto: { label: "Cryptocurrency", hint: "At today’s market value." },
      longterm: {
        label: "Long-term shares and funds",
        hint: "Held for growth and dividends. Only part of the value is counted; set the share you follow.",
      },
      business: {
        label: "Business stock for sale",
        hint: "At what it would sell for today, not what it cost.",
      },
      receivables: {
        label: "Money owed to you",
        hint: "Loans you expect to be repaid. Leave out debts you doubt you will see.",
      },
      pension: {
        label: "Pension you can withdraw",
        hint: "Treatment differs widely. Set the share you follow, or leave it out if you cannot access it.",
      },
      other: {
        label: "Anything else zakatable",
        hint: "Rental income saved, a deposit you will get back, and the like.",
      },
      account: {
        label: "Retirement or registered account",
        hint: "An RRSP, 401(k), pension or the like, on its own line below.",
      },
      foreign: {
        label: "Money in another currency",
        hint: "Savings back home or in a second account, converted at your rate.",
      },
    },
  },

  start: {
    metaTitle: "Zakat for beginners: do I have to pay, and how much?",
    metaDescription:
      "Zakat explained in plain words. Answer three simple questions to see if you have to pay, with today’s nisab in your own currency. Free, private, no sign-up.",
    eyebrow: "New to zakat? Start here",
    title: "Zakat, in plain words",
    lede: "You do not need to know anything to begin. This page explains zakat simply, and three quick questions tell you whether you have to pay.",
    whatTitle: "What is zakat?",
    whatBody:
      "Zakat is a yearly gift from your savings to people in need. It is one of the five pillars of Islam. If your savings stay above a set amount for a whole year, you give a small part of them: 2.5%. It purifies your wealth and helps the poor.",
    checkTitle: "Do I have to pay zakat?",
    checkLede: "Answer three questions. Nothing you choose here is saved or sent anywhere.",
    showIn: "Amounts shown in",
    q1: "Do you have any savings?",
    q1Hint: "Count cash at home, money in the bank, and gold or silver you keep.",
    q2: "Are your savings worth more than {amount}?",
    q2NoPrice: "Are your savings worth more than the price of 595 grams of silver?",
    q2Hint:
      "This amount is called nisab: the price of 595 grams of silver today. Some scholars use gold instead, which is {gold}.",
    q3: "Have you had at least this much for about a year?",
    q3Hint:
      "Zakat is due once your savings have stayed above nisab for one Islamic (lunar) year, about 354 days.",
    yes: "Yes",
    no: "No",
    notSure: "I’m not sure",
    noTitle: "You do not have to pay zakat now",
    noBody:
      "Zakat is only due on savings above nisab. You can still give charity (sadaqah) whenever you like, and it is rewarded. Check again if your savings grow.",
    notYetTitle: "Not yet",
    notYetBody:
      "Zakat becomes due when your savings have stayed above nisab for one Islamic year. Note today’s date and check again in a year. A free account can count the year for you and remind you.",
    yesTitle: "You probably have to pay zakat",
    yesBody:
      "Zakat is 2.5% of your savings: for every 1,000 you have, you give 25. The calculator adds everything up for you in a few minutes.",
    unsureTitle: "Let’s add it up together",
    unsureBody:
      "That is fine. The calculator asks about each kind of saving, one at a time, and tells you whether zakat is due and how much.",
    ctaCalculate: "Work out my zakat",
    ctaGuide: "Work it out with me, step by step",
    ctaYear: "Count the year for me",
    startAgain: "Start again",
    howMuchTitle: "How much do I give?",
    howMuchBody:
      "Zakat is 2.5% of your savings, which is one fortieth. To work it out, divide your savings by 40.",
    howMuchExample: "Example: savings of 200,000 ÷ 40 = 5,000 zakat.",
    countsTitle: "What counts",
    counts: [
      "Cash at home or in your wallet",
      "Money in bank accounts",
      "Gold and silver, including coins and bars",
      "Shares, funds, and crypto",
      "Goods your business holds to sell",
      "Money others owe you that you expect back",
    ],
    notCountsTitle: "What does not count",
    notCounts: [
      "The home you live in",
      "Your car, clothes, and furniture",
      "Things you use every day, like your phone",
      "Money you need for debts that are due now",
    ],
    jewelleryNote: "Jewellery you wear: scholars differ. The calculator lets you choose.",
    whenTitle: "When do I pay?",
    whenBody:
      "Once a year. Many people pick a day, often in Ramadan, and add up their savings on that day every year. Once zakat is due, pay it without delay.",
    missedTitle: "Missed past years?",
    missedBody:
      "If you have never paid, or missed some years, you can still put it right. Past zakat is owed like a debt: add it up and pay it as you are able.",
    missedLink: "Add up what you missed",
    whoTitle: "Who do I give it to?",
    whoBody:
      "To people in need: the poor, people who cannot meet their needs, people crushed by debt, travellers in difficulty, and the other groups named in the Quran (9:60). Many mosques and trusted charities collect it and pass it on. Zakat is not given to your parents or children, or by a husband to his wife: providing for them is already your duty. Other relatives in need can receive it.",
    wordsTitle: "Words you will see",
    words: [
      {
        term: "Nisab",
        meaning:
          "The least savings on which zakat is due: the price of 595 g of silver or 85 g of gold.",
      },
      {
        term: "Hawl",
        meaning: "One Islamic (lunar) year, about 354 days. Savings must stay above nisab this long.",
      },
      {
        term: "Sadaqah",
        meaning: "Any charity you give by choice, at any time, of any amount.",
      },
      {
        term: "Zakat al-Fitr",
        meaning:
          "A small payment for each person in the family, given before the Eid prayer at the end of Ramadan. It is separate from zakat on savings.",
      },
      {
        term: "Madhhab",
        meaning:
          "A school of Islamic law, such as Hanafi or Shafi‘i. Where they differ, Mizan lets you choose.",
      },
    ],
    askTitle: "Still not sure?",
    askBody:
      "That is normal. Ask the imam at your local mosque, or someone of knowledge you trust. Mizan helps you add things up; it does not give rulings.",
    guidesLink: "Read the zakat guides",
  },

  guide: {
    metaTitle: "Work out your zakat step by step",
    metaDescription:
      "A guided zakat calculator for beginners: one simple question at a time, each step explained in plain words, with today’s gold and silver prices. Free, private, no sign-up.",
    eyebrow: "Step by step",
    title: "Let’s work out your zakat together",
    lede: "One question at a time. Each step says what to count and why. If you don’t have something, skip it.",
    stepOf: "Step {n} of {total}",
    leave: "Leave for now: your answers are kept",
    ready: {
      title: "Before you start, have these near you",
      items: ["Your bank app or last statement", "The cash in your wallet and at home", "Your gold and silver, or just count the pieces", "Money someone owes you", "Bills you must pay this month"],
      guess: "Don’t have something? Guess. You can change it later.",
      go: "I’m ready",
    },
    next: "Next",
    back: "Back",
    skip: "I don’t have this",
    /** For someone who does not know an amount: a tip, and the amount marked as a guess. */
    notSure: "I’m not sure",
    /** Above round amounts to tap, for someone who does not know the figure. */
    rough: "Not sure? Tap the closest:",
    guess: { tip: "A round guess is fine. Put your best guess above: it is marked as a guess, and you can change it later.", marked: "Marked as a guess", undo: "Undo" },
    unsure: {
      cash: "Count the notes in your wallet and at home. If you can’t count it all now, think of what you usually keep, and round it.",
      bank: "Look at your bank app, a bank slip or the last ATM receipt, or ask at the bank. Add up every account.",
      gold: "Don’t know the weight? Pick your pieces from the pictures below, or ask a jeweller to weigh them.",
      jewellery: "Don’t know the weight? Pick your pieces from the pictures below, or ask a jeweller to weigh them.",
      silver: "Don’t know the weight? A jeweller can weigh it. A rough guess is fine for now.",
      more: "Shares: look up today’s value in your app or statement. A business: count stock at the price you sell it for, plus the cash in the till. Money owed to you: count only what you expect to get back.",
      debts: "Count only what you must pay soon: rent or bills due now, this month’s loan payment, or money you must give back now. Not the whole of a long loan like a mortgage.",
    },
    seeResult: "Show my zakat",
    amountsIn: "Amounts in {currency}",
    changeCurrency: "Change",
    onePage: "See it all on one page",
    have: {
      fromHome: "Your {amount} from the first page is filled in under cash. Tap anything else you have.",
      yours: "Count only what is yours, not your family’s.",
      title: "What do you have?",
      body: "Tap everything you have. Not sure? Press “{next}” and you will be asked about each one.",
      more: "Something else: shares, a business, money owed to you",
      /** The rest of what someone may have, which other pages answer: picked here so the answer can point to them. */
      also: {
        shop: "A shop",
        farm: "Crops or farm animals",
        family: "Zakat for others in my family",
        interest: "Interest from a bank",
        missed: "Years I did not pay",
      },
    },
    howWorked: "How it was worked out",
    difference: "What’s the difference?",
    /** The fold that holds a question's explanation, for those who want it. */
    help: "What to count",
    byWeight: "I know the weight",
    byValue: "I know what it’s worth",
    grams: "Weight in grams",
    tolaWeight: "Weight in tola",
    tolaHint: "1 tola is about 11.66 grams.",
    karat: "Purity (karat)",
    karatHint: "Look for a stamp on the clasp or inside a ring: 916 is 22 karat, 875 is 21, 750 is 18.",
    value: "What it’s worth today",
    amount: "Amount",
    worth: "Worth about {amount} at today’s price.",
    picker: {
      dontKnow: "I don’t know the weight",
      title: "Tap each piece you have",
      estimate: "About {weight}: a rough guess from typical weights.",
      hint: "Pieces vary a lot. A jeweller can weigh them for an exact figure.",
      use: "Use this weight",
      add: "Add one: {item}",
      remove: "Take one away: {item}",
      items: {
        ring: "Ring",
        earrings: "Earrings (pair)",
        nosePin: "Nose pin",
        chain: "Chain",
        bracelet: "Bracelet",
        bangle: "Bangle",
        necklace: "Necklace",
        coin: "Gold coin",
      },
    },
    steps: {
      currency: {
        title: "Which money do you use?",
        body: "Choose your currency. We show amounts in it, and today’s nisab: the least savings on which zakat is due.",
        nisab: "Nisab today: {silver} on silver, or {gold} on gold.",
        loading: "Getting today’s gold and silver prices…",
        unavailable:
          "Live prices are unavailable right now. You can carry on; we will ask for today’s prices before the end.",
        yours:
          "Count only what is yours. In a family, each person gives zakat on their own wealth: a wife on her own jewellery and savings, for example.",
      },
      cash: {
        title: "How much cash do you have?",
        body: "Count the notes and coins at home and in your wallet, as they are today. Zakat looks at what you have on the day you count.",
      },
      bank: {
        title: "How much is in your bank accounts?",
        body: "Add up current and savings accounts, and money in mobile wallets or payment apps.",
        difference:
          "Interest is different. If your bank paid you interest, leave it out here and give it away to charity separately. It is not yours to keep, and giving it away does not count as zakat.",
      },
      gold: {
        title: "Do you keep any gold?",
        body: "Count coins, bars, and gold you keep as savings rather than wear. If you know the weight, we work out its value from today’s price.",
        difference:
          "Karat says how pure the gold is. 24 karat is pure gold; 22 karat is 91.6% gold, 21 karat is 87.5%, and 18 karat is 75%. Only the gold in it is counted.",
      },
      jewellery: {
        title: "Do you wear gold jewellery?",
        body: "Rings, bangles, necklaces, and other gold jewellery you wear. Not sure whether yours counts? Counting it is the cautious choice.",
        question: "Is it counted for you?",
        notSure: "Not sure which you follow? Counting it is the cautious choice.",
        difference:
          "Scholars differ here. The Hanafi school counts jewellery you wear. The Maliki, Shafi‘i, and Hanbali schools do not count jewellery worn in the normal way. If you are not sure which you follow, counting it is the cautious choice, and you can ask your imam.",
      },
      silver: {
        title: "Do you keep any silver?",
        body: "Coins, bars, and silver you keep as savings.",
      },
      more: {
        title: "Do you have any of these?",
        body: "Tick what you have and enter what it is worth today. Most people can skip this step.",
        difference:
          "Shares you bought to sell soon count in full. Shares you keep for the long term count only in part, because much of a company’s value is buildings and machines, which are not zakatable; a quarter is a common estimate.",
      },
      debts: {
        title: "Do you owe money that is due now?",
        body: "Bills, rent, and loan payments you must make now are taken off before zakat is worked out.",
        difference:
          "Only what is due now is taken off. For a long loan like a mortgage, take off the payments due soon (many scholars say up to a year), not the whole amount still owed.",
      },
      nisab: {
        title: "Which nisab do you follow?",
        body: "Nisab is the line. If your savings are below it, no zakat is due. Not sure which? Leave it on silver: many scholars advise it, as it is better for the poor.",
        difference:
          "Nisab was set as 595 grams of silver or 85 grams of gold. Today silver is far cheaper, so the silver line is lower and more people pay zakat, which helps more people in need. Many scholars recommend silver for savings in money; some use gold. If you are not sure, choose silver.",
        prices: "Enter today’s price of one gram of gold and of silver where you live.",
      },
    },
    result: {
      guessed: "Some amounts are guesses: {items}. The answer is close, not exact. Check them before you give.",
      due: "Your zakat is {amount}",
      none: "No zakat is due",
      /** Above the zakat itself, in large type; then the share, and of what. */
      yours: "Your zakat this year",
      of: "{rate} of {net}",
      /** The answer's three things to do: give it, remember next year, keep it. */
      giveTitle: "Give it",
      dayTitle: "Remember next year",
      dayBody: "Zakat comes round once every Islamic year. Pick the day you will work it out each year:",
      dayToday: "Today",
      keepTitle: "Keep it on this phone",
      keepBody: "Your answers stay on this phone and nowhere else. Come back any time to see or change them.",
      /** Gold jewellery worn, entered: whether it is counted, and the other view. */
      jewelleryOut: "Your gold jewellery ({amount}) is not counted here: the Maliki, Shafi‘i and Hanbali view.",
      jewelleryIf: "Counted, as in the Hanafi view, your zakat would be {zakat}.",
      jewelleryIfNone: "Counted, as in the Hanafi view, no zakat would be due either.",
      jewelleryIn: "Your gold jewellery ({amount}) is counted here: the Hanafi view.",
      total: "Everything you counted comes to {total}.",
      debts: "Taking off debts due now ({debts}) leaves {net}.",
      above: "That is above nisab ({nisab}), so zakat is due: {rate} of {net} is {zakat}.",
      below: "That is below nisab ({nisab}), so no zakat is due now.",
      hawl: "This assumes you have had at least nisab for a whole Islamic year. If not, zakat is not due yet.",
      reminder: "Remind me next year",
      reminderHint: "Adds {date} to your calendar: one Islamic year from today.",
      reminderHintDay: "Adds {date} to your calendar: your zakat day.",
      reminderSummary: "Zakat: time to work it out again",
      reminderBody:
        "One Islamic year has passed since you last worked out your zakat. Check the date with your local moon-sighting.",
      print: "Print or save",
      ledger: "Keep this in a free account",
      ledgerHint: "It counts your year, records what you give, and reminds you when zakat is due.",
      calculator: "Check it in the full calculator",
      change: "Change my answers",
      who: "Who can receive zakat?",
      share: "Share this with family and friends",
      shareText: "Work out your zakat step by step, in plain words. Free and private:",
      /** Above links to the pages for the rest of what they picked, one line each. */
      alsoTitle: "Also for you",
      also: {
        shop: "Your shop: stock, the till, and money owed to you",
        farm: "Your harvest and animals, counted on their own",
        family: "Each person’s zakat, one at a time",
        interest: "Bank interest: set it aside and give it away",
        missed: "Catch up on the years you did not pay",
      },
    },
  },

  ramadan: {
    plan: "Plan your Ramadan giving",
    /** {when} is "in 120 days", "tomorrow", … in the page's language. */
    before: "Ramadan {year} begins around {date}, {when}.",
    during: "It is Ramadan, day {day}. Eid al-Fitr is around {date}.",
    hint: "Many people work out and give their zakat in Ramadan. The exact day depends on the moon sighting where you live.",
    duringHint: "Give Zakat al-Fitr before the Eid prayer.",
    /** 1–2 Shawwal: Eid where you live, or a day away. */
    eid: "Eid Mubarak. Zakat al-Fitr is given before the Eid prayer: if you have not given it yet, give it now.",
    today: "Today is {date}.",
    remind: "Remind me a week before Ramadan",
    reminderSummary: "Ramadan is coming: time to work out your zakat",
    reminderBody: "Ramadan begins in about a week. Work out your zakat and plan your giving.",
    fitrLink: "Work out Zakat al-Fitr",
  },

  phone: {
    nav: "Put Mizan on your phone",
    metaTitle: "Put Mizan on your phone: open it with one tap",
    metaDescription: "Add Mizan to your phone’s home screen in a few taps, with pictures for your own browser. Free, no app store, and it works without the internet.",
    eyebrow: "On your phone",
    title: "Put Mizan on your phone",
    lede: "Then it opens with one tap, like an app, next year and every year.",
    benefits: [
      "Free",
      "No app store",
      "Works without the internet",
    ],
    /** The same three facts, said as one sentence under the title. */
    benefitsLine: "It is free, needs no app store, and works without the internet.",
    installButton: "Add Mizan to my phone",
    installHint: "Your phone will ask you once. Tap “Install”.",
    installed: "Mizan is on your phone. Open it from your home screen any time.",
    installedNow: "Done. Look for Mizan on your home screen, with your other apps.",
    onComputer: "On a computer? Point your phone’s camera at this code, and this page opens on your phone.",
    pick: "Not your browser? Pick yours:",
    browsers: {
      safari: "Safari on iPhone",
      "ios-chrome": "Chrome on iPhone",
      chrome: "Chrome on Android",
      samsung: "Samsung Internet",
      edge: "Edge on Android",
      firefox: "Firefox on Android",
      computer: "On a computer",
    },
    inApp: "Opened inside WhatsApp, Instagram or Facebook? Those apps cannot add Mizan to your phone. Open this page in your phone’s own browser first: tap ⋮ or •••, then “Open in browser” (or “Open in Safari” or “Open in Chrome”). Then follow the steps below.",
    steps: {
      safari: [
        "Tap ••• at the bottom right of the screen.",
        "Tap “Share”.",
        "Scroll down and tap “Add to Home Screen”.",
        "Tap “Add” at the top right.",
      ],
      safariBar: [
        "Tap the Share button at the bottom of the screen: a square with an arrow pointing up.",
        "Scroll down and tap “Add to Home Screen”.",
        "Tap “Add” at the top right.",
      ],
      "ios-chrome": [
        "Tap the Share button at the right end of the address bar.",
        "Scroll down and tap “Add to Home Screen”.",
        "Tap “Add” at the top right.",
      ],
      chrome: [
        "Tap the three dots (⋮) at the top right of the screen.",
        "Tap “Install and create shortcut”. On older Chrome it says “Add to Home screen”.",
        "Tap “Install”.",
      ],
      samsung: [
        "Tap the menu (☰) at the bottom right of the screen.",
        "Tap “Add page to”.",
        "Tap “Home screen”.",
        "Tap “Add”.",
      ],
      edge: [
        "Tap the menu (•••) at the bottom of the screen.",
        "Tap “Add to phone”.",
        "Tap “Install”. Some phones say “Add”.",
      ],
      firefox: [
        "Tap the three dots (⋮) beside the address, at the top or the bottom of the screen.",
        "Tap “Add to Home screen”. On some sites it says “Install”.",
        "Tap “Add”.",
      ],
      computer: [
        "Open this page in Chrome or Edge on the computer.",
        "Click the install button at the right end of the address bar: a screen with an arrow. In Edge it says “App available”.",
        "Click “Install”. Mizan opens in a window of its own, and from the computer’s list of apps.",
      ],
    },
    safariNote: "Can’t find Share? It is a square with an arrow pointing up. Newer iPhones keep it behind ••• or in the menu beside the address; older ones show it in the bar at the bottom.",
    computerNote: "No install button? Open the browser’s menu (⋮ in Chrome, … in Edge) and look for “Install”.",
    // The words each browser shows, drawn in the pictures (PhonePictures).
    // Urdu and Bengali keep the English ones, as most phones there are set to English.
    labels: {
      share: "Share",
      bookmarks: "Bookmarks",
      newTab: "New Tab",
      copy: "Copy",
      addHome: "Add to Home Screen",
      print: "Print",
      cancel: "Cancel",
      add: "Add",
      chromeNewTab: "New tab",
      chromeIncognito: "New Incognito tab",
      chromeInstall: "Install and create shortcut",
      installTitle: "Install app",
      install: "Install",
      cancelAndroid: "Cancel",
      history: "History",
      downloads: "Downloads",
      settings: "Settings",
      addPageTo: "Add page to",
      quickAccess: "Quick access",
      homeScreen: "Home screen",
      addHomeTitle: "Add to Home screen",
      addToPhone: "Add to phone",
    },
    done: "That is all. The Mizan icon is now on your home screen.",
    helpTitle: "Helping someone else?",
    helpBody: "Ask them to open the camera on their phone and point it at this code. This page opens on their phone.",
    shareWhatsApp: "Send this page on WhatsApp",
    shareText: "Put Mizan, the free zakat helper, on your phone:",
    start: "Work out my zakat",
  },

  poster: {
    metaTitle: "A free zakat poster for your mosque",
    metaDescription:
      "Print a one-page poster that helps people in your mosque or community work out their zakat, with a code to scan. In eight languages.",
    nav: "Poster for your mosque",
    eyebrow: "For mosques and community centres",
    title: "A poster for your mosque",
    lede: "Print it on A4 and put it on the noticeboard. People scan the code with their phone and are taken to plain-words help in this language.",
    print: "Print the poster",
    headline: "Do you have to pay zakat?",
    points: [
      "Zakat is 2.5% of savings you have had for a year.",
      "It is due if your savings are worth more than nisab: the price of 595 grams of silver.",
      "Find out in three questions, free and private, in your own language.",
    ],
    scan: "Scan with your phone",
    orVisit: "or visit",
  },

  worksheet: {
    nav: "Paper worksheet",
    metaTitle: "A printable zakat worksheet to fill in by hand",
    metaDescription: "One page to print and fill in with a pen: what you have, what you owe, the nisab, and your zakat, step by step. For anyone who prefers paper, or a mosque helping its elders. Free, in eight languages.",
    eyebrow: "Work it out on paper",
    title: "Zakat on one sheet of paper",
    lede: "Print this page and fill it in with a pen, alone or with someone helping you. Write every amount in your own money.",
    print: "Print the worksheet",
    heading: "My zakat worksheet",
    day: "Date",
    currency: "My money (currency)",
    haveTitle: "1. What I have today",
    have: [
      "Cash at home and in my wallet",
      "Money in bank accounts",
      "Gold I keep as savings: grams × price per gram",
      "Silver: grams × price per gram",
      "Shares, funds, and savings schemes",
      "Goods for sale in my business",
      "Money people owe me that I expect back",
    ],
    haveTotal: "A. All of this added up",
    oweTitle: "2. What I must pay now",
    owe: [
      "Bills and rent due now",
      "Loan instalments and card balances due now",
    ],
    oweTotal: "B. All of this added up",
    netTitle: "3. What counts",
    net: "C. A minus B",
    nisabTitle: "4. The nisab",
    nisab: "D. Nisab today",
    nisabHint: "Many use 595 grams of silver × the price per gram; others use 85 grams of gold. Your mosque, or the code below, can tell you today’s amount.",
    nisabRule: "If C is less than D, there is no zakat to pay this year.",
    zakatTitle: "5. My zakat",
    zakat: "C ÷ 40 (the same as 2.5%)",
    notCounted: "Not counted: the home you live in, your car, furniture, clothes, and things you use.",
    tola: "1 tola = 11.66 grams.",
    jewellery: "Jewellery you wear: scholars differ. Ask your imam whether to count it.",
    help: "Need help or today’s prices? Scan the code, or ask at your mosque.",
  },

  applies: {
    metaTitle: "Do I pay zakat on my house, car, salary, or savings?",
    metaDescription:
      "Tap a thing to see whether zakat is due on it: the home you live in, your car, your salary, savings for Hajj or a wedding, land, rented property, gold, gems, loans, shares, and pensions. Plain words, and where scholars differ.",
    nav: "Do I pay zakat on…?",
    eyebrow: "What counts",
    title: "Do I pay zakat on…?",
    lede: "Tap what you are wondering about. You will see the short answer and why, in plain words.",
    verdicts: {
      yes: "Yes",
      no: "No",
      mostNo: "Most scholars say no",
      partly: "Only part of it",
      ifSaved: "Only what you still have",
      differ: "Scholars differ",
    },
    cases: {
      home: {
        label: "The home you live in",
        answer: "No. A home for your own use is not counted, however much it is worth.",
      },
      car: {
        label: "Your car, furniture, and things you use",
        answer: "No. Things you keep for your own use are not counted.",
      },
      salary: {
        label: "Your salary",
        answer:
          "Zakat is not paid on each salary. On your zakat day, whatever you still have saved from it is counted with your other savings.",
      },
      goals: {
        label: "Money saved for Hajj, a wedding, or a house",
        answer: "Yes, if it is still with you on your zakat day. Savings count whatever you plan to spend them on.",
      },
      bullion: {
        label: "Gold or silver coins and bars",
        answer: "Yes, at today’s value, by weight and purity.",
      },
      jewellery: {
        label: "Gold jewellery you wear",
        answer:
          "Scholars differ. The Hanafi school counts it. The Maliki, Shafi‘i, and Hanbali schools do not count jewellery worn in the normal way.",
      },
      gems: {
        label: "Diamonds, pearls, and other gems",
        answer: "No, unless you keep them to sell. Gems are not counted the way gold and silver are.",
      },
      landToSell: {
        label: "Land or property you bought to sell",
        answer: "Yes, at what it would sell for today, each year you hold it.",
      },
      landToLive: {
        label: "Land you bought to build your own home",
        answer: "Most scholars say no, because it is not for sale. If you decide to sell it, it counts from then.",
      },
      rental: {
        label: "Property you rent out",
        answer: "The building is not counted. The rent you have saved by your zakat day is counted with your savings.",
      },
      business: {
        label: "Goods in your shop or business",
        answer:
          "Yes, at what they would sell for today. The shop itself, its shelves, and its equipment are not counted.",
      },
      lent: {
        label: "Money you lent to someone",
        answer:
          "Yes, if you expect to get it back. If you doubt you will, many scholars say you pay on it when it is returned.",
      },
      shares: {
        label: "Shares and funds",
        answer:
          "Yes. Shares you trade count in full. For shares you keep for the long term, only part of the value is counted; a quarter is a common estimate.",
      },
      crypto: {
        label: "Cryptocurrency",
        answer: "Scholars who allow holding it count it like money, at today’s value.",
      },
      pension: {
        label: "A pension you cannot draw yet",
        answer:
          "Scholars differ. Many say pay on it once you can draw it; others count the part you could take out today.",
      },
      bonds: {
        label: "Savings certificates and bonds",
        answer:
          "The amount you put in counts. Interest is not yours to keep: give it away separately, and it does not count as zakat.",
      },
    },
  },

  sources: {
    metaTitle: "Where Mizan’s zakat rules come from: Quran and hadith",
    metaDescription:
      "The Quran verses and hadith behind zakat: the 2.5% rate, nisab in silver and gold, the year, the eight groups who receive it, and Zakat al-Fitr, in plain words.",
    nav: "Where this comes from",
    eyebrow: "Sources",
    title: "Where this comes from",
    lede: "Each rule Mizan uses, and the verse of the Quran or the hadith it rests on, in plain words.",
    note: "Hadith are named by their collection rather than a number, because numbering differs between editions. Gram weights are the common modern conversions of the old measures. For your own situation, ask a scholar.",
    /** Whether a named scholar has reviewed the rulings: never claimed unless it happened. */
    review: {
      none: "No named scholar has reviewed these pages yet. Until one has, take them as a careful starting point, and ask someone of knowledge you trust.",
      done: "Reviewed by {name} on {date}.",
      ask: "Are you a scholar who would review them? Please write to {email}.",
    },
    items: [
      {
        rule: "Zakat is a duty and one of the five pillars of Islam.",
        source:
          "The Quran pairs prayer and zakat many times, as in 2:43 and 2:110. The Prophet ﷺ said Islam is built on five, zakat among them (Sahih al-Bukhari, Sahih Muslim).",
      },
      {
        rule: "It purifies your wealth.",
        source: "“Take from their wealth a charity to purify them and cause them to grow” (Quran 9:103).",
      },
      {
        rule: "Nothing is due below nisab: 595 grams of silver, or 85 grams of gold.",
        source:
          "No zakat is due on less than five awqiyah of silver (Sahih al-Bukhari, Sahih Muslim). Nothing is due on gold until it reaches twenty dinars (Sunan Abi Dawud).",
      },
      {
        rule: "The rate is 2.5%, one fortieth.",
        source: "On two hundred dirhams held for a year, five dirhams are due (the hadith of ‘Ali, Sunan Abi Dawud).",
      },
      {
        rule: "Zakat is due once a year has passed over the wealth.",
        source: "No zakat is due on wealth until a year has passed over it (Sunan Abi Dawud, Sunan Ibn Majah).",
      },
      {
        rule: "Eight groups receive zakat.",
        source:
          "The poor, the needy, those who collect it, those whose hearts are being won over, freeing captives, people in debt, in the way of God, and the stranded traveller (Quran 9:60).",
      },
      {
        rule: "Zakat is not for the family of the Prophet ﷺ.",
        source: "Charity is not lawful for Muhammad or the family of Muhammad (Sahih Muslim).",
      },
      {
        rule: "Giving to a relative in need is rewarded twice.",
        source: "Charity to the poor is charity; to a relative it is two: charity and keeping family ties (Sunan al-Tirmidhi).",
      },
      {
        rule: "Many scholars let a wife give her zakat to a husband in need.",
        source: "The hadith of Zaynab, the wife of Ibn Mas‘ud (Sahih al-Bukhari, Sahih Muslim). Scholars differ on whether it was about zakat or voluntary charity.",
      },
      {
        rule: "Zakat al-Fitr: one sa‘ for each person, before the Eid prayer.",
        source:
          "The Prophet ﷺ made Zakat al-Fitr a duty, a sa‘ of dates or of barley, on every Muslim, young and old, to be given before people go out to the prayer (Ibn ‘Umar, Sahih al-Bukhari, Sahih Muslim).",
      },
      {
        rule: "Given after the Eid prayer, it counts as ordinary charity.",
        source: "Whoever gives it before the prayer, it is accepted zakat; whoever gives it after the prayer, it is one of the charities (Ibn ‘Abbas, Sunan Abi Dawud).",
      },
      {
        rule: "Giving does not make you poorer.",
        source: "Charity does not decrease wealth (Sahih Muslim).",
      },
    ],
  },

  who: {
    metaTitle: "Who can receive zakat? Can I give zakat to my family?",
    metaDescription:
      "Tap a person to see whether your zakat can go to them: parents, brothers and sisters, a husband or wife, people in debt, charities, mosques, and more. Plain words, and where scholars differ.",
    nav: "Can I give zakat to…?",
    eyebrow: "Giving your zakat",
    title: "Can I give zakat to…?",
    lede: "Tap who you are thinking of. You will see the answer in plain words, and where scholars differ.",
    pick: "Who are you thinking of?",
    verdicts: {
      yes: "Yes",
      ifNeed: "Yes, if they are in need",
      no: "No",
      mostNo: "Most scholars say no",
      differ: "Scholars differ",
    },
    cases: {
      parents: {
        label: "My mother or father",
        answer:
          "No. Looking after your parents and grandparents is already your duty, so zakat given to them does not count. Help them from your other money.",
      },
      children: {
        label: "My son or daughter",
        answer:
          "No. The same goes for grandchildren: providing for them is already your duty.",
      },
      wife: {
        label: "My wife",
        answer: "No. A husband must already provide for his wife, so his zakat cannot go to her.",
      },
      husband: {
        label: "My husband",
        answer:
          "Scholars differ. Many allow a wife to give her zakat to her husband if he is in need, following the hadith of Zaynab, the wife of Ibn Mas‘ud. Others, including the Hanafi school, do not. Ask your imam.",
      },
      siblings: {
        label: "My brother or sister",
        answer:
          "Yes, if they are in need. Many scholars say it is even better: it is charity and it keeps family ties. If they live with you and you already support them, ask your imam.",
      },
      relatives: {
        label: "An uncle, aunt, cousin, or in-law",
        answer: "Yes, if they are in need. Giving to family in need is rewarded twice: as charity and as keeping family ties.",
      },
      poor: {
        label: "A poor neighbour, friend, or stranger",
        answer:
          "Yes, if they cannot meet their basic needs. You do not have to tell them it is zakat; give in a way that keeps their dignity.",
      },
      debt: {
        label: "Someone who cannot pay their debts",
        answer: "Yes. People weighed down by debts they cannot pay are named in the Quran (9:60) among those who receive zakat.",
      },
      student: {
        label: "A student in need",
        answer: "Yes, if they are poor and cannot cover their living costs while they study.",
      },
      charity: {
        label: "A charity or zakat collector",
        answer:
          "Yes, if they keep zakat apart and pass it only to people who can receive it. Ask them how they use zakat before you give.",
      },
      mosque: {
        label: "Building or running a mosque",
        answer:
          "Most scholars say no: zakat goes to people in need, not to buildings. Support the mosque from your sadaqah instead.",
      },
      sayyid: {
        label: "A Sayyid (descendant of the Prophet ﷺ)",
        answer:
          "Most scholars say no: the Prophet ﷺ said zakat is not for his family. Help them with gifts or sadaqah instead.",
      },
      nonMuslim: {
        label: "Someone who is not Muslim",
        answer: "Most scholars say zakat is for Muslims in need. You can help anyone with sadaqah.",
      },
      wealthy: {
        label: "Someone who is not in need",
        answer: "No. Zakat is for people in need and the other groups named in the Quran, not for people who already have enough.",
      },
      employee: {
        label: "My worker, as part of their pay",
        answer:
          "No. Zakat cannot pay what you owe someone for their work. You can give zakat to a worker in need on top of their pay.",
      },
    },
    groups: [
      "The poor",
      "People in need",
      "Those who collect it",
      "Winning hearts",
      "Freeing captives",
      "People in debt",
      "In the way of Allah",
      "Stranded travellers",
    ],
    eight:
      "The Quran (9:60) names eight groups who receive zakat: the poor, the needy, those who collect it, those whose hearts are being won over, freeing captives, people in debt, in the way of God, and stranded travellers.",
    ask: "Not sure about your case? Ask the imam at your mosque.",
  },

  fitr: {
    metaTitle: "Zakat al-Fitr (fitrana) calculator for your household",
    metaDescription:
      "Work out Zakat al-Fitr (fitrana, zakat fitrah) for everyone you provide for: who gives it, how much, and when it is due before the Eid prayer. Free, no account.",
    appName: "Mizan Zakat al-Fitr calculator",
    eyebrow: "End of Ramadan",
    title: "Zakat al-Fitr calculator",
    lede: "One set amount for yourself and each person you provide for, children included, given before the Eid prayer. Enter the amount your mosque or council announced this year.",
    people: "People you provide for",
    peopleHint: "Including yourself.",
    perPerson: "Amount per person ({currency})",
    perPersonHint: "The amount your mosque or council announces this year: the price of one sa‘ of staple food where you live.",
    needPeople: "Count everyone you provide for: a whole number from 1 to {max}.",
    needAmount: "Enter the per-person amount your mosque or council announced.",
    line: "{people} × {amount}",
    total: "Zakat al-Fitr to give",
    schools:
      "Schools differ on giving food or its value in money, and on the size of the measure. Follow the guidance of those you trust; this only does the multiplication.",
    ledgerLink: "Make a free account",
    ledgerRest: "to keep it on record beside your zakat, with a statement at the end of the year.",
    sections: [
      {
        heading: "Who gives it",
        body: "Every Muslim who has more than they need for the day and night of Eid gives it for themselves and for those they are responsible for: a spouse, young children, and other dependants. Most schools include a child born before sunset on the last day of Ramadan. The Hanafi school ties the duty to owning wealth at the nisab beyond one’s needs.",
      },
      {
        heading: "How much",
        body: "One sa‘ of the local staple food per person: roughly 2.5 to 3 kg of dates, barley, raisins, wheat, or rice. The Hanafi school accepts half a sa‘ of wheat and allows its value in money; most other scholars prefer the food itself. Councils and mosques announce a money amount each Ramadan from local prices, so Mizan does not guess it.",
      },
      {
        heading: "When it is due",
        body: "Before the Eid al-Fitr prayer. Many give it a day or two earlier so it reaches the poor in time; the Shafi‘i school allows it from the start of Ramadan, and the Hanafi school earlier still. Given after the prayer, it counts as ordinary charity and the duty remains owed. It goes to the poor and needy, so they too can celebrate.",
      },
      {
        heading: "It is not zakat on savings",
        body: "Zakat al-Fitr is due per person, whatever you own above the day’s needs. Zakat on savings is 2.5% of what you hold above nisab for a lunar year.",
      },
    ],
    calculatorLink: "Work out zakat on your savings",
    faqTitle: "Questions",
    faq: [
      {
        q: "Do I pay Zakat al-Fitr for my children?",
        a: "Yes. The head of the household gives it for every dependant, including children who rely on them. Most scholars also include a child born before the end of Ramadan.",
      },
      {
        q: "Can I give money instead of food?",
        a: "The Hanafi school permits giving the value in money, and many councils announce a money amount for that reason. The Maliki, Shafi‘i, and Hanbali schools prefer the staple food itself. Follow the scholars you trust.",
      },
      {
        q: "Is Zakat al-Fitr the same as fitrana or zakat fitrah?",
        a: "Yes. Fitrana (South Asia), zakat fitrah (Southeast Asia), and sadaqat al-fitr all name the same duty at the end of Ramadan.",
      },
      {
        q: "What if I missed the deadline?",
        a: "Give it as soon as you can. Given after the Eid prayer, it counts as charity rather than Zakat al-Fitr, but the duty is not cancelled by being late.",
      },
    ],
  },

  ask: {
    nav: "Ask a question",
    metaTitle: "Zakat questions and answers: search in plain words",
    metaDescription: "Type a word, like gold, salary, or mother, and see every answer about it: what counts, who can receive zakat, Zakat al-Fitr, missed years, and the words you will hear. Free.",
    eyebrow: "Questions and answers",
    title: "Ask a question about zakat",
    lede: "Type a word or two, like gold, salary, or mother. You will see every answer that mentions it.",
    searchLabel: "What do you want to know?",
    placeholder: "For example: gold",
    allTitle: "All questions",
    resultsTitle: "Answers",
    none: "No answer mentions that yet. Try another word, or ask a scholar you trust.",
    more: "More on this page:",
  },

  missed: {
    nav: "Missed past years? How to catch up",
    metaTitle: "Missed zakat for past years? How to catch up, step by step",
    metaDescription:
      "Never paid zakat, or missed some years? What to do, in plain words, with a simple tally of what you owe and a plan to pay it a little each month. Free, no sign-up.",
    eyebrow: "Catching up",
    title: "Missed some years? You can still put it right",
    lede: "Many people only learn about zakat later in life. Zakat from past years is still owed, like a debt, and paying it now is what matters. There is no extra penalty, and it is never too late to start.",
    tallyTitle: "Add up what you owe",
    yearsLabel: "How many years did you miss?",
    yearsHint: "Count from the first year your savings reached the nisab. A guess is fine.",
    sameLabel: "Roughly how much did you have each year? ({currency})",
    sameHint: "What you had saved on your zakat day, in the money of that time. If you are not sure, guess a little high, so you know it is covered.",
    differentButton: "It was different each year",
    sameButton: "It was about the same each year",
    eachHint: "Leave a year empty if you had less than the nisab then, or nothing saved.",
    planLabel: "Pay it",
    planNow: "All at once",
    planOver: "Over {months}",
    total: "Owed for past years",
    line: "2.5% of what you had, for each year you counted",
    perMonth: "{amount} a month for {months}",
    needYears: "Enter how many years, from 1 to {max}.",
    needAmount: "Enter roughly what you had.",
    stepsTitle: "What to do, step by step",
    steps: [
      "Don’t panic and don’t feel ashamed. Allah is Most Forgiving, and wanting to put this right is itself a good deed.",
      "Work out roughly how many years you missed, starting from the first year your savings reached the nisab.",
      "For each year, guess what you had on your zakat day. A rough number is enough; write it down.",
      "Take 2.5% of each year and add them up. The tally above does this for you.",
      "Pay as soon as you can. If you can’t pay it all at once, give what you can now and set aside a fixed amount each month until it is done.",
      "From now on, keep one day each year as your zakat day, so it doesn’t build up again.",
    ],
    guideLink: "Work out this year’s zakat",
    whoLink: "Who can receive zakat",
    faqTitle: "Questions people ask",
    faq: [
      {
        q: "Do I owe it for years when I didn’t know about zakat?",
        a: "Most scholars say yes: zakat is due on the wealth whether or not you knew, so past years are still owed. A few say someone who truly didn’t know isn’t held to it. Paying is the safer choice; if it worries you, ask a scholar you trust.",
      },
      {
        q: "I can’t remember how much I had. What do I do?",
        a: "Make your best honest guess. You aren’t asked to know what you can’t know. Many scholars advise guessing a little high, so you are sure the debt is covered; anything extra counts as charity.",
      },
      {
        q: "Do I pay the old amounts, or more because prices have gone up?",
        a: "Scholars differ. Many say you owe the amount that was due at the time. Others say to adjust when your currency has lost a lot of value, for example by working it out in gold. Giving more is always allowed.",
      },
      {
        q: "Does charity I already gave count?",
        a: "Most scholars say it counts only if you meant it as zakat when you gave it. Charity given without that intention is still rewarded, but it doesn’t settle zakat.",
      },
      {
        q: "Does last year’s unpaid zakat lower what I owe the next year?",
        a: "Some scholars say yes: unpaid zakat is a debt, so it comes off your savings before the next year is worked out, which makes the total a little lower. This tally doesn’t take it off, so it errs on the side of being sure.",
      },
      {
        q: "Can I pay it a little at a time?",
        a: "Pay as soon as you reasonably can. If you can’t pay it all at once, scholars allow paying what you can now and the rest as you are able. Keep a note of what you have paid, so you know when it is done.",
      },
    ],
  },

  /** My zakat (/my): one person's zakat year, kept on this phone. */
  my: {
    /** Its name in the Menu, the top bar and the home-screen app's shortcuts. */
    nav: "My zakat",
    metaTitle: "My zakat: your zakat year in one place",
    metaDescription:
      "Your zakat day with a reminder every year, this year's zakat, what you have given and what is left, past years, interest to give away, and a record of every year. Free, private, kept on your phone.",
    appName: "Mizan My zakat",
    eyebrow: "My zakat",
    title: "Your zakat year, in one place",
    lede: "When it is due, how much, what you have given, and what to do next. Kept on this phone only.",
    faqTitle: "Questions",
    faq: [
      {
        q: "Where is this kept?",
        a: "Only in this browser, on this phone. Nothing is sent to Mizan. Save a copy now and then, or open a free account to keep it on every device.",
      },
      {
        q: "How do I move it to a new phone?",
        a: "Under “Keep it safe”, tap “Move to a new phone”, then scan the picture it shows with your new phone, or type its code there. You can also save a copy as a file and restore it on the new phone.",
      },
      {
        q: "Why choose a zakat day?",
        a: "Zakat is due once a full Islamic year has passed over your savings. Keeping one day each year, such as 1 Ramadan, makes sure a year never goes by without it.",
      },
    ],
    /** The Islamic months, as the account names them in each language. */
    months: [
      "Muharram",
      "Safar",
      "Rabi al-Awwal",
      "Rabi al-Thani",
      "Jumada al-Awwal",
      "Jumada al-Thani",
      "Rajab",
      "Shaban",
      "Ramadan",
      "Shawwal",
      "Dhul-Qadah",
      "Dhul-Hijjah",
    ],
    /** A day of the Islamic year: "1 Ramadan". */
    dayMonth: "{day} {month}",
    /** An Islamic year: "1448 AH". */
    year: "{year} AH",
    /** This year's zakat, at the top, as large as the answer's. */
    top: {
      title: "This year’s zakat",
      due: "2.5% of {net}, above the nisab of {nisab}.",
      below: "{net} is below the nisab of {nisab}.",
      lastYear: "Last year ({year}): {amount}.",
      same: "About the same this year.",
      more: "{amount} more this year: check anything that changed a lot.",
      less: "{amount} less this year: check anything that changed a lot.",
      changeFigures: "Change my figures",
      send: "Send to family or the imam",
      workings: "How it was worked out",
      notCounted: "{amount} · not counted",
      /** In the summary to send: a line that is not counted. */
      notCountedLine: "{label} (not counted)",
      inCurrency: "Money in {currency}",
      yours: "Yours",
      nisab: "Nisab",
      calculator: "See every figure in the full calculator",
      /** Signed in, with nothing worked out on this phone. */
      inAccount: "Your account keeps this year’s zakat, worked out from everything you have put in it, and what you have given.",
      openAccount: "Open my account",
      noteGiven: "Note zakat I gave",
    },
    /** The first step, until it is worked out. */
    work: {
      title: "Work out your zakat",
      new: "A few minutes, one question at a time.",
      prices: "Today’s gold and silver prices are needed to finish.",
      start: "Work it out, step by step",
      finish: "Finish it",
    },
    /** The step for giving it, and what has been given. */
    give: {
      title: "Give it",
      of: "{given} of {due}",
      allGiven: "all given",
      left: "{amount} left",
      overdue: "Your zakat day was {days} ago, so what is left is owed now. Give it as soon as you can.",
      all: "I gave all {amount}",
      rest: "I gave the {amount} left",
      part: "I gave part of it",
      amount: "I gave",
      to: "To (optional)",
      toHint: "A relative, the mosque…",
      toChoices: ["A relative in need", "A neighbour", "The mosque’s zakat fund", "A charity"],
      on: "On",
      add: "Add to what I have given",
      where: "Where to give it",
      neighbours: "Give it to a family near you, checked by a mosque",
      plan: "Too much at once? {amount} a month",
      planBody: "Give it, or put it aside, a little each month, and it is all done by your zakat day.",
      today: "Today",
      remind: "Remind me each month",
      google: "Add each month to Google Calendar",
      /** {link} is chooseLink, a link to the zakat day. */
      chooseFirst: "{link} and what is left can be spread over the months before it.",
      chooseLink: "Choose your zakat day",
      remove: "Remove {amount} given on {date}",
      close: "Close this year and keep a record",
      /** The monthly plan in a calendar. */
      event: {
        title: "Zakat: give or put aside {amount}",
        titleEach: "Zakat: give or put aside {amount} a month",
        note: "This month’s share of your zakat, from your plan in Mizan. When you give it, note it in My zakat.",
        noteLink: "This month’s share of your zakat, from your plan in Mizan. When you give it, note it in My zakat: {link}",
        noteEach: "This month’s share of your zakat, from your plan in Mizan: {amount} a month. When you give it, note it in My zakat: {link}",
        noteLast:
          "This month’s share of your zakat, from your plan in Mizan: {amount} a month, and {last} the last month. When you give it, note it in My zakat: {link}",
      },
    },
    /** The step for the zakat day: chosen with one tap, then when it comes. */
    day: {
      title: "Your zakat day",
      choose: "Choose your zakat day",
      today: "Today.",
      inDays: "{date}, in {days}.",
      progress: "How far through the year you are, counted in the Islamic calendar.",
      remind: "Remind me every year",
      googleHint: "Adds your next zakat day. It comes about 11 days earlier each year, so come back after it to add the next one.",
      change: "Change the day",
      yearCalendar: "Add the Islamic year to my calendar: Ramadan, the Eids, Arafah and more",
      yearGoogle: "Add to Google Calendar: {name}, {date}",
      yearFile: "Or download the whole Islamic year as a calendar file",
      body: "One day each Islamic year to work out your zakat and give it. Tap one:",
      nextOn: "next on {date}",
      todayIs: "Today: {day}",
      same: "the same day each year",
      note: "Many choose 1 Ramadan. If you do not know when your savings first reached the nisab, any day you keep to is fine.",
      other: "Or another day",
      dayLabel: "Day",
      monthLabel: "Month",
      use: "Use this day",
      otherNext: "{day} is next on {date}.",
      /** The zakat day in a calendar, and the Islamic year's next day. */
      event: {
        note: "Your zakat day from Mizan: update your figures, work out your zakat, and give it. The date follows the Umm al-Qura calendar; check your local moon sighting.",
        next: "It comes about 11 days earlier each year, so after this one, add the next from My zakat: {link}",
        yearNext: "Next in the Islamic year:",
        yearBack: "Come back to My zakat after it to add the next: {link}",
        /** The calendar's reminder a week before a day. */
        week: "{summary}: in a week",
      },
    },
    /** The step for keeping it safe. */
    keep: {
      title: "Keep it safe",
      body: "All of this stays on this phone, and nowhere else. Clearing the browser deletes it.",
      save: "Save a copy as a file",
      restore: "Restore a copy",
      print: "Print",
      restored: "Restored. Everything from your copy is back.",
      notACopy: "That file is not a Mizan copy.",
      choose: "Choose a Mizan copy to restore",
      /** {link} is everyDeviceLink, a link to open an account. */
      everyDevice: "Want it on every device? {link} and your figures, zakat day and payments come with you.",
      everyDeviceLink: "Open a free account",
      /** On a phone with nothing kept yet. */
      otherPhone: "Used Mizan on another phone?",
      bringCode: "Bring everything over with a code",
      restoreSaved: "Restore a saved copy",
    },
    /** The line at the top of every page as the zakat day comes near. */
    notice: {
      today: "Today is your zakat day.",
      soon: "Your zakat day is in {days}.",
      open: "Open My zakat",
      hide: "Hide until next year",
    },
    /** Under the home page's "Pick up where you left off". */
    seeAll: "See all of it in My zakat",
    /** The links to it from the guide's answer and from the calculator. */
    fromGuide: "My zakat: your zakat day, what you gave, and what is next",
    fromCalc: "Saved in My zakat: note what you give, and get a reminder every year",
    alsoToDo: "Also to do",
    record: "Your record",
    recordLine: "{given} given of {due}",
    everythingElse: "Everything else",
    ramadan: { title: "Ramadan", day: "Day {day} of Ramadan", in: "In {days}" },
    /** Keeping My zakat on the home screen. */
    install: {
      pitch:
        "Keep My zakat one tap away: your zakat day, what is left, and what to do next open from your home screen like an app. No app store, and it works without the internet.",
      title: "On your home screen",
      install: "Install Mizan",
      ios: "In Safari, tap {share}, then {add}.",
      browser: "In your browser menu, choose {install} or {add}.",
      share: "Share",
      addHome: "Add to Home Screen",
      installWord: "Install",
      showMe: "Show me how, with pictures →",
      dismiss: "Dismiss",
    },
    /** Moving everything to a new phone with a code. */
    move: {
      title: "Getting a new phone?",
      body: "Move everything to it with a code. No account, and only eight letters and numbers to type.",
      scan: "On your new phone, scan this with the camera:",
      picture: "A picture to scan that opens {link}",
      orType: "Or open My zakat there, tap “I have a code”, and type:",
      once: "Works once, for the next {minutes} minutes.",
      codeLabel: "The code from your old phone",
      bring: "Bring it here",
      bringing: "Bringing it…",
      newCode: "Make a new code",
      move: "Move to a new phone",
      haveCode: "I have a code",
      badCode: "A code is 8 letters and numbers, like K7P4-QX2M. Check it and try again.",
      replace: "This phone already keeps some figures. Replace them with the ones from your old phone?",
      unchanged: "Nothing was changed.",
      cannotOpenHere: "That copy could not be opened here. Try “Restore a copy” with a saved file instead.",
      cannotOpen: "That copy could not be opened. Make a new code on your old phone.",
      done: "Brought over. Everything from your old phone is here.",
      couldNotMake: "Could not make a code. Please try again.",
      noSeal: "This browser cannot seal a copy. Use “Save a copy” instead.",
      fromOld: "From your old phone",
      /** {code} is the code, shown as typed. */
      fromLink: "Bring your zakat day, figures, payments and record from your old phone to this one. Code {code}.",
      notNow: "Not now",
      howTo: "On your old phone, open My zakat and tap “Move to a new phone”. Then type the code it shows.",
      /** The server's English messages, in this language. */
      errors: {
        "Could not reach Mizan. Check your connection and try again.":
          "Could not reach Mizan. Check your connection and try again.",
        "That copy could not be read. Please try again.": "That copy could not be read. Please try again.",
        "Please make a new code.": "Please make a new code.",
        "Check the code and try again.": "Check the code and try again.",
        "That code has run out or was already used. Make a new one on your old phone.":
          "That code has run out or was already used. Make a new one on your old phone.",
      },
      tooMany: "Too many tries. Wait {minutes} minutes, then try again.",
    },
    /** What to do next. A test keeps these the same as TODO_WORDS in src/lib/my-zakat.ts. */
    todo: {
      ledger: "See this year’s zakat in your account",
      work: "Work out this year’s zakat",
      prices: "Gold and silver prices have moved: check your figures",
      overdue: "Your zakat day was {days} ago: give what is left now",
      giveNow: "Give your zakat, or this month’s share of it",
      giveLeft: "Give what is left of this year’s zakat",
      interest: "Give away the bank interest you set aside",
      day: "Choose your zakat day, so it comes round each year",
      today: "Today is your zakat day: update your figures",
      soon: "Your zakat day is in {days}: update your figures",
      missed: "Keep paying off past years",
      repay: { one: "A repayment you owe is due", other: "{count} repayments you owe are due" } as Counted,
      farm: "Give the share of your harvest or herd",
      fasts: { one: "Make up 1 missed fast before Ramadan", other: "Make up {count} missed fasts before Ramadan" } as Counted,
      fidya: "Give the fidya for fasts you cannot make up",
      fitr: "Give Zakat al-Fitr before the Eid prayer",
      ramadan: "Ramadan is in {days}: plan your giving",
    },
    /** The summary to send. A test keeps these the same as SUMMARY_WORDS in src/lib/my-zakat.ts. */
    summary: {
      title: "My zakat for {year} AH",
      day: "Zakat day: {day}",
      due: "Zakat: {zakat} (2.5% of {net}, above the nisab of {nisab})",
      none: "No zakat due: {net} is below the nisab of {nisab}",
      given: "Given: {given} · {left}",
      left: "Left: {amount}",
      allGiven: "All given",
      counted: "What I counted:",
      debts: "Debts due now",
      footer: "Worked out with Mizan: {link}",
    },
    /** The Islamic year's days in a calendar. A test keeps these the same as YEAR_WORDS in src/lib/my-zakat.ts. */
    islamicYear: {
      check: "Expected by the Umm al-Qura calendar; your local moon sighting may move it by a day.",
      newYear: { summary: "Islamic new year", description: "1 Muharram." },
      ashura: { summary: "Ashura", description: "10 Muharram. Many fast this day, with a day before or after." },
      ramadan: { summary: "Ramadan begins", description: "1 Ramadan. A good time to work out your zakat in Mizan." },
      lastTen: { summary: "The last ten nights", description: "The 21st night of Ramadan is tonight, the evening before 21 Ramadan." },
      night27: { summary: "The 27th night", description: "The 27th night of Ramadan is tonight, the evening before 27 Ramadan." },
      eidFitr: { summary: "Eid al-Fitr", description: "1 Shawwal. Give Zakat al-Fitr before the Eid prayer." },
      dhulHijjah: { summary: "The first ten days of Dhul Hijjah", description: "1 Dhul Hijjah: the best days of the year for good deeds." },
      arafah: { summary: "Day of Arafah", description: "9 Dhul Hijjah. Fasting it is greatly rewarded for those not on Hajj." },
      eidAdha: { summary: "Eid al-Adha", description: "10 Dhul Hijjah." },
      zakatDay: { summary: "Zakat day", description: "Your zakat day from Mizan: update your figures, work out your zakat, and give it." },
    },
    /** What the phone's other tools keep. A test keeps these the same as PHONE_WORDS in src/lib/phone-features.ts. */
    lines: {
      missed: { title: "Past years", left: "{amount} still to give", done: "All paid off" },
      farm: {
        title: "Crops and animals",
        give: "Give {what}",
        crop: "{kg} kg of your harvest",
        herd: "{count} from your {herd}",
        herds: { sheep: "sheep and goats", cattle: "cattle", camels: "camels" },
      },
      interest: { title: "Bank interest (not zakat)", toGive: "{amount} to give away", given: "{amount} given away" },
      family: {
        title: "Your family",
        people: { one: "1 person, weighed on their own", other: "{count} people, each weighed on their own" } as Counted,
      },
      fitr: {
        title: "Zakat al-Fitr",
        status: { one: "{amount} for 1 person, before the Eid prayer", other: "{amount} for {count} people, before the Eid prayer" } as Counted,
      },
      fasts: {
        title: "Missed fasts",
        left: { one: "1 fast to make up", other: "{count} fasts to make up" } as Counted,
        toGive: "{amount} to give",
        kaffarah: "{days} of kaffarah",
        done: "All made up",
      },
      debts: { title: "Money lent and borrowed", owedToYou: "{amount} owed to you", youOwe: "you owe {amount}", done: "All paid back" },
      pledges: {
        title: "Help a family near you",
        status: { one: "1 promise: see if it arrived", other: "{count} promises: see if they arrived" } as Counted,
      },
    },
  },

  /** Where to give zakat (/give): who first, six questions for a charity, give quietly and soon. */
  give: {
    nav: "Where to give, and which charity",
    metaTitle: "Where to give your zakat: who first, and how to choose a charity",
    metaDescription: "Relatives in need first, then neighbours, your town, and where need is greater. Six questions to ask a charity before you give it your zakat, and why to give quietly and soon. With the evidence.",
    appName: "Mizan where-to-give guide",
    eyebrow: "Giving well",
    title: "Where to give your zakat",
    lede: "You have worked out what you owe. Now: who should it go to first, how to choose a charity, and how to give it.",
    /** The calculator's link here, once zakat is due. */
    fromCalc: "Where to give it, and how to choose a charity",
    near: {
      title: "Who first: start close, then go outwards",
      lede: "Not your parents, children, or wife: you already provide for them, so it must go to others.",
      steps: [
        { title: "Relatives in need", detail: "A brother, sister, aunt, cousin: twice the reward." },
        { title: "Neighbours and people you know", detail: "Someone whose need you have seen." },
        { title: "People in your own town", detail: "Through your mosque or a local charity." },
        { title: "Where the need is greater", detail: "Famine, war, or disaster elsewhere." },
      ],
    },
    charity: {
      title: "Six questions to ask a charity",
      lede: "A good charity is glad to answer. Tick each one it answers clearly.",
      questions: [
        "Do you keep zakat apart from other donations?",
        "Does zakat go only to the eight kinds of people the Quran names?",
        "How soon is it given out? (Within weeks, not years.)",
        "Do you take running costs from zakat, and how much?",
        "Are you registered, and are your accounts public?",
        "Can you tell me where my zakat went?",
      ],
      allGood: "Good answers to all six: you can give with confidence.",
      count: "{ticked} of {total} answered well. Tick each one the charity answers clearly.",
    },
    quietly: { title: "Give it quietly", body: "Hiding your charity is better than showing it, and reminding someone of what you gave cancels its reward. Give in a way that keeps their dignity." },
    soon: { title: "Give it soon", body: "Once zakat is due, do not hold on to it: the people it belongs to are waiting. You may give it early, but not late." },
    eight: {
      title: "Only to the eight",
      body: "Zakat may go only to the eight kinds of people the Quran names: the poor, the needy, those who collect it, those whose hearts are being won, freeing captives, people in debt, in the way of Allah, and the stranded traveller.",
      check: "Check a person you are unsure about on {link}",
    },
    law: {
      title: "Where the law has a say",
      places: [
        { name: "Malaysia", text: "Zakat paid to your state’s zakat body (Lembaga Zakat Selangor, PPZ-MAIWP and the others) is rebated against your income tax, up to the tax you owe. Given anywhere else, you lose the rebate." },
        { name: "Indonesia", text: "BAZNAS and the licensed zakat bodies (LAZ) collect zakat on income at 2.5% a month. Giving through them is how it is reported." },
        { name: "Pakistan", text: "What your bank deducts on 1 Ramadan is zakat already given on that money: take it off what you owe, and give the rest yourself." },
        { name: "Canada", text: "Only registered charities can give you a tax receipt, and a gift directed to a named family generally cannot be receipted. Giving to a person directly is still zakat, without a receipt." },
      ],
    },
    next: { who: "Check a person before giving", sadaqah: "Charity without money" },
    faq: [
      { q: "Do I have to tell the person it is zakat?", a: "No. As long as they are someone who may receive it, you can simply give it. Many scholars prefer not to say, to spare their dignity." },
      { q: "Can I give all my zakat to one person?", a: "The Hanafi, Maliki, and Hanbali schools allow it, as long as they may receive it, and many prefer giving enough to truly lift one family over a little to many. The Shafi‘i school asks that it be shared among the groups that can be found." },
      { q: "Can I pay it early?", a: "Yes, most scholars allow paying before your zakat day, for example to help someone in need now. Paying late, once it is due, is not allowed without a reason." },
    ],
  },
  /** The Ramadan giving page (/ramadan): zakat, the last ten nights, and Zakat al-Fitr. */
  ramadanPage: {
    /** In the Menu. */
    nav: "Ramadan: the last ten nights",
    metaTitle: "Ramadan giving: zakat, fitrana, and a last-ten-nights plan",
    metaDescription: "Everything you give in Ramadan in one place: work out your zakat, your household's Zakat al-Fitr, and spread a gift over the last ten nights with a reminder each evening. Free, no sign-up.",
    appName: "Mizan Ramadan giving planner",
    eyebrow: "Ramadan",
    title: "Your Ramadan giving, in one place",
    lede: "Three things, in the order they come: your zakat, a gift spread over the last ten nights, and Zakat al-Fitr before the Eid prayer.",
    /** The three steps across the top; the first and last are also links under the page. */
    steps: { zakat: "Work out my zakat", nights: "Plan the last ten nights", fitr: "Zakat al-Fitr for my family" },
    fasts: "Fasts I missed last year",
    /** {link} is `link`, a link to the step-by-step guide (or, for `fitr`, to Zakat al-Fitr). */
    zakat: { title: "Before or early in Ramadan: your zakat", body: "Many people keep Ramadan as their zakat day, so they work it out once a year at the same time. {link}. Zakat that is already due should not be held back to wait for Ramadan or the last ten nights.", link: "Work it out step by step" },
    nights: { title: "The last ten nights", body: "Laylat al-Qadr, the Night of Decree, is better than a thousand months, and it is sought in the odd nights of the last ten. No one knows which night it is, so many people give something every night to be sure they give on it." },
    fitr: { title: "Before the Eid prayer: Zakat al-Fitr", body: "A set amount for each person in your household, so the poor can celebrate too. {link}.", link: "Work out your household’s fitrana" },
    planOnly: { title: "A plan, not a payment", body: "Mizan never takes or passes on money. It makes the plan and the reminders; you give through your mosque, a charity you trust, or directly to people in need. Many charities also let you schedule a gift for each of the last ten nights." },
    planner: {
      title: "Your last-ten-nights plan",
      lede: "Choose an amount. Mizan spreads it over the nights and gives you a reminder for each evening. You give through your mosque or a charity you trust; nothing is paid here.",
      currency: "Currency",
      amount: "Amount to give in total",
      spread: "How to spread it",
      odd: "Twice as much on the odd nights",
      oddDetail: "When Laylat al-Qadr is most hoped for: the 21st, 23rd, 25th, 27th, and 29th.",
      same: "The same every night",
      list: "Your plan, night by night",
      /** {n} is the night of Ramadan, 21 to 30. */
      night: "Night {n}",
      oddNight: "(an odd night)",
      /** The night begins at sunset the evening before: {date} is that evening, e.g. “Tue, Mar 9”. */
      evening: "Evening of {date}",
      remind: "Add a reminder for each night",
      google: "Add each night to Google Calendar",
      file: "Or download the calendar file",
      dates: "Dates follow the Umm al-Qura calendar and may move a day with your local moon sighting.",
      passed: "The last ten nights of this Ramadan have passed. May Allah accept your giving.",
      /** In the calendar: each night's reminder, and its note. */
      eventOne: "Night {n} of Ramadan: give {amount}",
      eventNote: "Your last-ten-nights plan from Mizan. Laylat al-Qadr is sought in the odd nights. The date follows the Umm al-Qura calendar; check your local moon sighting.",
      /** In Google Calendar: one reminder repeated each evening, with the whole plan in its note. */
      eventEach: "The last ten nights: give tonight’s share",
      eventList: "Your last-ten-nights plan from Mizan:",
      eventLine: "Night {n} ({date}): {amount}",
      eventEnd: "Laylat al-Qadr is sought in the odd nights. The dates follow the Umm al-Qura calendar; check your local moon sighting.",
    },
    faq: [
      { q: "Which night is Laylat al-Qadr?", a: "No one knows for certain. The Prophet ﷺ told us to seek it in the odd nights of the last ten, and many hope for the 27th. Giving every night makes sure you give on it." },
      { q: "Can my zakat be part of the plan?", a: "If your zakat falls due during Ramadan, you can give it over these nights, as long as it reaches people who may receive zakat. Do not hold back zakat that is already due to wait for them. Many people keep zakat and voluntary charity apart so they know which is which." },
      { q: "Does Mizan take the money?", a: "No. Mizan only makes the plan and the calendar reminders, in your browser. Nothing you type is stored or sent." },
      { q: "What if Ramadan has 29 days?", a: "Then there are nine nights from the 21st. The plan follows the Umm al-Qura calendar; if your local moon sighting moves Ramadan by a day, the nights move with it." },
    ],
  },
  /** The missed fasts page (/fasts): why they were missed, a count to make up, fidya and kaffarah. */
  fastsPage: {
    /** In the Menu. */
    nav: "Fasts I missed",
    metaTitle: "Missed fasts: making them up, fidya and kaffarah",
    metaDescription: "Missed Ramadan fasts? See what to do for your reason: make them up, pay fidya if you never can, or kaffarah for a fast broken on purpose. Count what is left, work out the amount, and get a reminder.",
    appName: "Mizan missed fasts helper",
    eyebrow: "Fasting",
    title: "Fasts I missed",
    lede: "Whatever the reason, it can be put right. Tap why you missed them, count what is left, and tick them off as you go.",
    when: { title: "When to make them up", body: "Any day outside Ramadan and the two Eids, one day for each day missed. They do not have to be in a row. Try to finish before the next Ramadan; ‘A’ishah would make hers up in Sha‘ban. Mondays and Thursdays are good days: the Prophet ﷺ liked to fast them." },
    /** {link} is `link`, a link to the missed years page. */
    years: { title: "Years of missed fasts?", body: "Count your best estimate and start, a few each week. Allah does not ask more of a soul than it can bear. If you also left zakat for years, the {link} works out what is owed.", link: "catch-up page" },
    next: { ramadan: "Get ready for Ramadan", my: "Keep track in My zakat" },
    /** Over the evidence, which is in English. */
    why: { title: "Why", makeUp: "Making them up", fidya: "Fidya", kaffarah: "Kaffarah", oath: "Broken oaths" },
    faq: [
      { q: "I delayed making them up until the next Ramadan came. What now?", a: "Make them up after this Ramadan. Most scholars (the Maliki, Shafi‘i and Hanbali schools) add a fidya for each day if the delay had no good reason; the Hanafi school asks only that you make them up." },
      { q: "Can I pay fidya instead of making up fasts because fasting is hard for me?", a: "No. Fidya is only for someone who cannot fast now and is not expected to be able to, such as the very old or someone with a lasting illness. If you may be able to fast later, make the days up then." },
      { q: "Who receives fidya and kaffarah?", a: "Poor and needy people, as food or its value. Many mosques and charities collect fidya in Ramadan and turn it into meals." },
      { q: "I ate by mistake, having forgotten I was fasting.", a: "Your fast is still sound: carry on fasting. The Prophet ﷺ said, “Whoever forgets while fasting and eats or drinks, let him complete his fast, for it was Allah who fed him and gave him drink” (Bukhari and Muslim)." },
    ],
    /** Why they were missed, as buttons, and what follows from each. */
    reasons: {
      ill: { label: "I was ill or travelling", answer: "Make up each day you missed, one for one, before next Ramadan if you can. No money is due." },
      period: { label: "My period, or after childbirth", answer: "Make up each day you missed. The prayers missed in those days are not made up." },
      baby: { label: "I was pregnant or breastfeeding", answer: "Make up each day when you are able. Scholars differ on more: some add fidya for each day if you feared only for the baby. Ask a scholar you trust." },
      old: { label: "I am too old or ill to ever fast", answer: "You do not make them up. Instead, feed one poor person for each day: this is fidya. Put the days under “Fidya” below." },
      broke: { label: "I broke a fast on purpose", answer: "Make that day up, turn to Allah in repentance, and pay kaffarah: fast 60 days in a row. Only if you truly cannot, feed 60 poor people. Scholars differ on whether eating on purpose needs kaffarah or only intercourse does." },
      oath: { label: "I swore an oath and broke it", answer: "Feed or clothe ten poor people. Only if you cannot, fast three days. Put it under “Broken oaths” below." },
    },
    helper: {
      whyTitle: "Why did you miss them?",
      makeUpTitle: "Fasts to make up",
      howMany: "How many days did you miss?",
      notSure: "Not sure? Count your best guess. Allah knows your effort.",
      /** Shown together: “3 fasts left · 2 made up”. */
      left: { one: "1 fast left", other: "{count} fasts left" } as Counted,
      madeUp: { one: "1 made up", other: "{count} made up" } as Counted,
      allDone: "All made up. May Allah accept them.",
      madeOne: "I made up a fast",
      undo: "Undo one",
      remind: "Remind me on Mondays and Thursdays",
      google: "Add Mondays and Thursdays to Google Calendar",
      file: "Or download the calendar file",
      eventTitle: "Make up a fast",
      eventNote: "A day to make up one of the fasts you missed, from Mizan. Eat suhoor before dawn and make the intention. When you have fasted it, tap “I made up a fast” in Mizan.",
      /** The alarm the evening before; {title} is eventTitle. */
      eventAlarm: "Tomorrow: {title}",
      foodTitle: "Giving instead",
      foodLede: "Counted in meals: feeding one poor person for a day. Many mosques announce what that costs each Ramadan.",
      currency: "Currency",
      perDay: "Feeding one person for a day costs",
      useFitr: "Use my Zakat al-Fitr amount ({amount})",
      fidyaTitle: "Fidya",
      fidyaDays: "Days you will never be able to fast",
      fidyaTotal: { one: "Fidya: {amount} (1 meal)", other: "Fidya: {amount} ({count} meals)" } as Counted,
      given: "I have given it",
      kaffarahTitle: "Kaffarah for a fast broken on purpose",
      kaffarahDays: "Ramadan fasts broken on purpose",
      /** **…** is bold. {days} is “60 days” as the language says it; {each} is a number. */
      kaffarahFast: "Fast **{days} in a row** ({each} for each).",
      kaffarahFeed: "Only if you truly cannot: feed {people}.",
      kaffarahFeedCost: "Only if you truly cannot: feed {people}, {amount}.",
      done: "Done",
      oathsTitle: "Broken oaths",
      oaths: "Oaths you broke",
      oathFeed: "Feed or clothe **{people}** ({each} for each).",
      oathFeedCost: "Feed or clothe **{people}** ({each} for each): {amount}.",
      oathFast: "Only if you cannot: fast {days} ({each} for each).",
      /** {people} above: how many poor people to feed. */
      people: { one: "1 poor person", other: "{count} poor people" } as Counted,
      giveTo: "Give it to people in need, or to a mosque or charity that will feed them.",
      whereToGive: "Where to give",
      otherReasons: "Too old or ill to fast, broke a fast on purpose, or broke an oath? Tap that reason above and Mizan works out what to give.",
    },
  },
  sadaqahPage: {
    /** In the Menu. */
    nav: "Charity without money",
    metaTitle: "Sadaqah without money: 18 kinds of charity from the hadith",
    metaDescription: "You do not need money to give charity. A smile, a kind word, moving harm off the road, water, planting a tree: the sadaqah the Prophet ﷺ named, each with its source, and one to do today.",
    appName: "Mizan everyday sadaqah",
    eyebrow: "Charity that costs nothing",
    title: "Sadaqah you can give today, without money",
    lede: "Charity is not only for people with money. The Prophet ﷺ named these, and many more. Pick one and do it today.",
    /** {link} is `link`, a link to the step-by-step guide. */
    zakat: { title: "Sadaqah and zakat", body: "Zakat is a set share of wealth, owed once a year by those who have enough. Sadaqah is any good you give freely, at any time, and anyone can give it. If you have no money to give, you still have these. To find out whether you owe zakat, start {link}.", link: "here" },
    next: { guide: "Do I owe zakat as well?", quiz: "Zakat in ten questions" },
    faq: [
      { q: "Is a smile really charity?", a: "Yes. The Prophet ﷺ said, “Your smile in the face of your brother is sadaqah”, reported by al-Tirmidhi. He also said a good word is sadaqah, in Bukhari and Muslim." },
      { q: "Does this replace zakat?", a: "No. Someone who owes zakat must still pay it from their wealth. These are extra good deeds, open to everyone." },
    ],
    /** Over today's deed; then over the next one, after “Show me another”. */
    today: "Today’s sadaqah",
    orThis: "Or this one",
    another: "Show me another",
    share: "Share this",
    letGo: { text: "Do it, and let it go: there is nothing to write down or count. The Prophet ﷺ said, “Do not count what you give, lest Allah count what He gives you.”", ref: "Sahih al-Bukhari and Sahih Muslim, from Asma’ bint Abi Bakr" },
    allTitle: "All of them",
    allLede: "Tap one to see where it comes from.",
    /** Under “All of them”, until a scholar has checked how strong each hadith is. */
    sourcesNote: "Each one shows where it comes from. How strong each hadith is will be shown once a scholar has checked the gradings.",
    /**
     * What to do, the words it comes from, and where they are found. A grade
     * at the end of a source (“; graded hasan”) shows only once a scholar has
     * checked the gradings; translations leave it out.
     */
    deeds: {
      smile: { title: "Smile at someone", text: "“Your smile in the face of your brother is sadaqah.”", ref: "Sunan al-Tirmidhi, from Abu Dharr; graded hasan" },
      word: { title: "Say a kind word", text: "“A good word is sadaqah.”", ref: "Sahih al-Bukhari and Sahih Muslim, from Abu Hurayrah" },
      road: { title: "Move something harmful off the road", text: "“Removing something harmful from the road is sadaqah.”", ref: "Sahih al-Bukhari and Sahih Muslim, from Abu Hurayrah" },
      help: { title: "Help someone carry their load", text: "“Helping a man onto his mount, or lifting his things onto it for him, is sadaqah.”", ref: "Sahih al-Bukhari and Sahih Muslim, from Abu Hurayrah" },
      peace: { title: "Make peace between two people", text: "“Acting justly between two people is sadaqah.”", ref: "Sahih al-Bukhari and Sahih Muslim, from Abu Hurayrah" },
      steps: { title: "Walk to the prayer", text: "“Every step you take towards the prayer is sadaqah.”", ref: "Sahih al-Bukhari and Sahih Muslim, from Abu Hurayrah" },
      dhikr: { title: "Say SubhanAllah", text: "“Every tasbih is sadaqah, every takbir is sadaqah, every tahmid is sadaqah, every tahlil is sadaqah. Enjoining good is sadaqah, and forbidding evil is sadaqah.”", ref: "Sahih Muslim, from Abu Dharr" },
      duha: { title: "Pray two rak‘ahs in the morning", text: "Every joint of your body owes a sadaqah each day, and “two rak‘ahs of Duha are enough for all of it.”", ref: "Sahih Muslim, from Abu Dharr" },
      plant: { title: "Plant a tree or a seed", text: "“No Muslim plants a tree or sows a crop, and a bird, a person, or an animal eats from it, but it is sadaqah for him.”", ref: "Sahih al-Bukhari and Sahih Muslim, from Anas ibn Malik" },
      water: { title: "Give someone water", text: "“Pouring water from your bucket into your brother’s bucket is sadaqah.”", ref: "Sunan al-Tirmidhi, from Abu Dharr; graded hasan" },
      guide: { title: "Show someone the way", text: "“Guiding a man who has lost his way is sadaqah, and seeing for someone whose sight is poor is sadaqah.”", ref: "Sunan al-Tirmidhi, from Abu Dharr; graded hasan" },
      family: { title: "Spend on your family", text: "“When a man spends on his family, hoping for its reward, it is sadaqah for him.”", ref: "Sahih al-Bukhari and Sahih Muslim, from Abu Mas‘ud al-Ansari" },
      food: { title: "Share your food at home", text: "“You will be rewarded for whatever you spend seeking Allah’s pleasure, even the morsel you put in your wife’s mouth.”", ref: "Sahih al-Bukhari and Sahih Muslim, from Sa‘d ibn Abi Waqqas" },
      harm: { title: "Hold back from harming anyone", text: "“Keep your harm away from people: that is a sadaqah from you to yourself.”", ref: "Sahih al-Bukhari and Sahih Muslim, from Abu Dharr" },
      date: { title: "Give even half a date", text: "“Protect yourselves from the Fire, even with half a date; and whoever cannot find it, then with a good word.”", ref: "Sahih al-Bukhari and Sahih Muslim, from ‘Adi ibn Hatim" },
      respite: { title: "Give someone more time to repay you", text: "“If the debtor is in hardship, give him time until it is easier for him; and to let it go as charity is better for you, if only you knew.”", ref: "Quran 2:280" },
      teach: { title: "Teach something useful", text: "“When a person dies, his deeds end except for three: an ongoing charity, knowledge that benefits others, or a righteous child who prays for him.”", ref: "Sahih Muslim, from Abu Hurayrah" },
      animal: { title: "Be kind to an animal", text: "A man gave water to a thirsty dog, and Allah forgave him. They asked, “Is there reward for us even in animals?” He said, “In every living thing there is reward.”", ref: "Sahih al-Bukhari and Sahih Muslim, from Abu Hurayrah" },
    },
  },
  interestPage: {
    /** In the Menu. */
    nav: "My bank paid me interest",
    metaTitle: "My bank paid me interest: what do I do with it?",
    metaDescription: "Interest (riba) your bank paid you is not yours to keep: give it away, not as zakat, and leave it out when you count your zakat. Type the amounts and see what to do, with the evidence.",
    appName: "Mizan bank interest helper",
    eyebrow: "Bank interest",
    title: "My bank paid me interest. What now?",
    lede: "Many people find interest on their bank statement without having asked for it. It is not yours to keep, but it is easy to put right.",
    stop: { title: "Stop it coming", body: "Ask your bank to move your money to a current account that pays no interest, or to an Islamic account. In many countries a savings account pays interest whether you want it or not; moving it is the lasting fix." },
    /** **…** is bold. {link} is `link`, a link to the step-by-step guide. */
    charges: { title: "What about the bank’s own charges?", body: "Interest you **pay** on a loan or a card is a separate and more serious matter: it is riba too. Clear interest-bearing debt as soon as you can, and talk to a scholar you trust about your situation. Debts due now are taken off your wealth in the {link}.", link: "step-by-step guide" },
    next: { guide: "Work out my zakat without the interest", give: "Where to give" },
    /** Over the evidence, which is in English. */
    why: "Why",
    faq: [
      { q: "Can I leave the interest in the bank instead?", a: "Most scholars say no: take it out and give it away, so it does not stay with the bank or grow its business." },
      { q: "Can I give it to my poor relative?", a: "Yes, many scholars allow giving it to anyone poor, relatives included, since you are not giving it as your own charity." },
      { q: "I did not know, and kept interest for years.", a: "Scholars differ. Some, like Ibn Taymiyyah, apply the verse “whoever receives a warning from his Lord and stops may keep what is past” (2:275) to someone who did not know. Others say to give away what you can still work out. Either way, stop it now, and do not despair of Allah’s mercy." },
    ],
    helper: {
      title: "Separate it from your money",
      currency: "Currency",
      balance: "What the account holds now",
      paid: "Interest it has paid you",
      statement: "On a statement it may be called “interest” or “credit interest”. Profit from a genuine Islamic account is not interest.",
      /** Under the bar: the account less the interest, and the interest. */
      yours: "Yours",
      interest: "Interest",
      /** **…** is bold. {amount} is the interest. */
      giveAway: "Give away **{amount}**: to the poor, or to public good like a well or a road. Hope for no reward; you are getting rid of it.",
      notZakat: "It is **not your zakat**, and does not count towards it. Your zakat comes from your own money.",
      /** {yours} is the account less the interest; {total} is all of it. */
      count: "When you work out your zakat, count **{yours}** from this account, not {total}.",
      given: "I have given away {amount}",
      /** {link} is `my`, a link to My zakat. */
      done: "Done. {link} will not remind you about it.",
      remind: "Until you tick it, {link} will remind you to give it away.",
      my: "My zakat",
    },
  },
  shopPage: {
    nav: "Zakat on my shop",
    metaTitle: "Zakat on a shop or small business: what counts, in pictures",
    metaDescription:
      "Zakat for shopkeepers: count the goods you sell at today's price, the cash in the till, and money customers owe; take off what you owe suppliers. The shop, shelves, fridges, and van are not counted. Free, no sign-up.",
    appName: "Mizan shop zakat calculator",
    eyebrow: "For shopkeepers",
    title: "Zakat on your shop",
    lede: "What you sell, and the money it brings in, is counted once a year. The shop and what you use to run it are not.",
    sameDay: { title: "Count on the same day each year", body: "Pick a day (many choose a day in Ramadan) and count then, every Islamic year. Stock goes up and down during the year; only what is there on that day is counted, at what it would sell for that day." },
    price: { title: "Which price for the stock?", body: "Most scholars say the price it would sell for on the day. Some allow the wholesale price, what it would cost to buy again, which is lower. If you are unsure, use the selling price: it is the careful choice." },
    /** {link} is `link`, a link to the step-by-step guide. */
    more: { title: "More than a shop?", body: "Gold, shares, or property you rent out have their own rules. The {link} asks about everything, one thing at a time.", link: "step-by-step guide" },
    /** The page's two next steps. */
    next: { give: "Where to give it", family: "Zakat for the rest of the family" },
    faq: [
      {
        q: "My stock is worth a lot but I have little cash. How do I pay?",
        a: "Zakat is on the stock's value even if it is not sold yet. You can pay over the coming weeks as sales come in; the Hanafi school also allows giving goods from the shop at their value.",
      },
      {
        q: "Do I count money customers owe me?",
        a: "Yes, money you expect to be paid. Debts you may never get back are counted only when (and if) they are paid.",
      },
      {
        q: "What about a business partner?",
        a: "Each partner counts their own share of the business with their own savings.",
      },
    ],
    /** Above the evidence, which is in English. */
    why: "Why",
    /** The planner: what counts in pictures, then the figures and the answer. */
    planner: {
      whatTitle: "What counts, and what does not",
      whatBody: "What you sell, and the money it brings in, is counted. What you use to run the shop is not.",
      counted: "Counted",
      notCounted: "Not counted",
      /** The pictures: counted first, then not. */
      items: {
        goods: "Goods for sale",
        till: "Cash in the till and bank",
        owed: "Money customers owe you",
        building: "The shop itself",
        shelves: "Shelves and counters",
        fridges: "Fridges and machines",
        scales: "Scales and tools",
        van: "Your van or bike",
      },
      figuresTitle: "Your shop’s figures",
      currency: "Currency",
      fields: {
        business: { label: "Goods on the shelves and in storage", hint: "What they would sell for today. Count once, on the same day each year." },
        cash: { label: "Cash: in the till and at home", hint: "" },
        bank: { label: "Bank: the shop’s account and your own", hint: "Leave out any interest the bank paid." },
        receivables: { label: "Money customers owe you", hint: "Only what you expect to be paid. Leave out debts you may never get back." },
        debts: { label: "What you owe now: suppliers and other debts due", hint: "Taken off." },
      },
      others: "Also counted, from your other answers",
      change: "Change these in the calculator",
      nisab: "Nisab",
      /** A nisab choice: {weight} is `grams`, or `tola` where nisab is weighed in tola. */
      silver: "Silver ({weight})",
      gold: "Gold ({weight})",
      grams: "{grams} g",
      tola: "{tola} tola, {grams} g",
      priceFailed: "Today’s price could not be loaded",
      priceLoading: "Loading today’s price…",
      /** The scale's own side, against the nisab. */
      you: "All you own, less debts",
      /** {amount} is in large type. */
      due: "Your zakat: {amount}",
      none: "Below the nisab: no zakat this year",
      dueBody: "This is all your zakat, your shop included. Most scholars ask for it in money; the Hanafi school also allows giving goods from the shop at their value.",
      noneBody: "Count again on the same day next Islamic year.",
      saved: "Saved in My zakat: track what you give",
    },
  },

  familyPage: {
    nav: "Zakat for my family",
    metaTitle: "Zakat for the whole family: each person on their own",
    metaDescription:
      "Is zakat counted for the whole family together? No: each person owes on what is theirs. Add your wife or husband, children, and parents, and see who owes, and how much, against today's nisab. Free, private, no sign-up.",
    appName: "Mizan family zakat calculator",
    eyebrow: "For the household",
    title: "Zakat for your family, one person at a time",
    lede: "Zakat is not counted for a household together. Each person owes on what is theirs. Add everyone, and see who owes and how much.",
    why: { title: "Why not add it all together?", body: "Because the Quran and the Sunnah speak to each owner about their own wealth. A family that adds everything together may pay when no one owes (four people each just under the nisab), or miss the one person who does (a mother with her own gold). Each person is weighed against the nisab alone." },
    whose: { title: "Whose is it?", body: "A wife’s jewellery, her mahr, and her own savings are hers, even if her husband bought them. Money a husband keeps for the house is his. A son who earns his own wage owns it. If you are unsure whether something was a gift or a loan, ask the person: it belongs to whoever it was given to." },
    /** {link} is `link`, a link to the step-by-step guide. */
    paying: { title: "Paying for someone else", body: "A husband, a father, or a grown child may pay someone’s zakat for them from their own money, as long as that person knows and agrees, since zakat needs the owner’s intention. For each person’s full picture (silver, shares, business stock), use the {link} once for each of them.", link: "step-by-step guide" },
    next: { guide: "Work out one person in full, step by step", give: "Where to give it" },
    faq: [
      {
        q: "My wife has gold but no money of her own. Who pays?",
        a: "The zakat is hers, on her gold, if it reaches the nisab (in the Hanafi view, worn jewellery included). She can sell a little of it to pay, or her husband can pay it for her with her agreement. He is not obliged to.",
      },
      {
        q: "Do I pay zakat on my children’s savings?",
        a: "Most scholars say a child’s own wealth is zakatable, and the parent pays it from the child’s money. The Hanafi school says zakat is not due on a child’s wealth until they are grown.",
      },
      {
        q: "Is anything stored?",
        a: "The names and figures stay in this browser only, so you can come back to them. Nothing is sent to Mizan.",
      },
    ],
    /** The planner: a card for each person, weighed against the nisab alone. */
    planner: {
      pricesTitle: "Currency and nisab",
      currency: "Currency",
      weighIn: "Weigh gold in",
      grams: "grams",
      tola: "tola",
      nisab: "Nisab",
      /** A nisab choice: {weight} is `weightGrams`, or `weightTola` where nisab is weighed in tola. */
      silver: "Silver ({weight})",
      gold: "Gold ({weight})",
      weightGrams: "{grams} g",
      weightTola: "{tola} tola, {grams} g",
      priceFailed: "Today’s price could not be loaded",
      priceLoading: "Loading today’s price…",
      /** After the silver nisab's price, following a dot. */
      cautious: "the lower, more cautious one",
      intro: "Put each person’s own things on their own card: a wife’s jewellery and mahr are hers, a son’s savings are his. Count gold jewellery too if you follow the Hanafi school; most other scholars leave out jewellery that is worn.",
      /** Each card's label, and the buttons that add one. */
      relations: {
        me: "Me",
        spouse: "Wife or husband",
        son: "Son",
        daughter: "Daughter",
        mother: "Mother",
        father: "Father",
        other: "Someone else",
      },
      /** How each is named inside a sentence when no name was typed. */
      say: {
        me: "you",
        spouse: "your wife or husband",
        son: "your son",
        daughter: "your daughter",
        mother: "your mother",
        father: "your father",
        other: "this person",
      },
      yourName: "Your name (optional)",
      name: "Name (optional)",
      remove: "Remove {name}",
      fromMine: "From your own figures",
      allYouOwn: "All you own: {amount}",
      /** Follows `allYouOwn` when debts were taken off. */
      lessDebts: ", less debts: {amount}",
      change: "Change them",
      cash: "Cash and savings",
      goldGrams: "Gold, in grams",
      goldTola: "Gold, in tola",
      karat: "Karat",
      debts: "Debts due now",
      has: "Has",
      youOwe: "You owe this, from your own money.",
      /** {name} is the person's name, or how `say` names them; the sentence's first letter is made a capital. */
      theyOwe: "{name} owes this, from their own money.",
      under: "Under the nisab",
      /** Under the nisab: for you, and for anyone else. */
      nothingYou: "Nothing to pay on what is yours alone.",
      nothingThem: "Nothing to pay on what is theirs alone.",
      add: "Add someone",
      /** {amount} is in large type. */
      gives: "Your family gives {amount}",
      noOne: "No one in your family owes zakat",
      /** When adding everyone together would mislead: {names} lists, in `say`'s words, who is under the nisab alone. `pooledOne` is for one person who is not you; `pooledMany` for you, or for more than one. */
      pooledOne: "Added together, your family has {amount}, over the nisab. But zakat is counted for each person on what is theirs, and on their own, {names} is under the nisab.",
      pooledMany: "Added together, your family has {amount}, over the nisab. But zakat is counted for each person on what is theirs, and on their own, {names} are under the nisab.",
      eachPays: "Each person pays from their own money. Someone else, a husband or a father, can pay it for them as a gift, with their knowledge.",
      child: "A child’s own money: most scholars say zakat is due on it, paid by the parent from the child’s money. The Hanafi school says it is not due until the child is grown.",
    },
  },

  quizPage: {
    nav: "Zakat in ten questions",
    metaTitle: "Zakat quiz: learn the basics in two minutes",
    metaDescription:
      "Ten picture questions: do you pay zakat on your house, your gold, your Hajj savings? Can your zakat go to your parents, your brother, someone in debt? Tap yes or no and see why.",
    appName: "Mizan zakat quiz",
    eyebrow: "Learn by playing",
    title: "Zakat in ten questions",
    lede: "Look at the picture, tap Yes or No, and see at once why. It takes two minutes.",
    /** {applies} and {who} become the titles of the two pages the answers come from, each a link. */
    source: { title: "Where the answers come from", body: "Every answer is the one on “{applies}” and “{who}”, with the Quran and hadith behind it a tap away there. Where scholars differ, the quiz asks only what most of them agree on." },
    next: "Find out if I have to pay",
    faq: [
      {
        q: "Is my score saved?",
        a: "No. Nothing is stored or sent. Play as often as you like.",
      },
    ],
    /** For Ask's search: a way in for someone who has not heard of the quiz. */
    ask: { q: "Learn the basics of zakat quickly", a: "Ten picture questions, each answered at once with the reason. It takes two minutes." },
    /** The game: a picture, a question, Yes or No, and a score. */
    game: {
      /** Above each picture's name: a question from “Do I pay zakat on…?”, then one from “Can I give zakat to…?”. End with “…” where the name completes it. */
      applies: "Do I pay zakat on…",
      who: "Can I give zakat to…",
      /** A missed question, asked again with the score; {label} is the picture's name, its first letter made small unless {label} comes first. */
      missedApplies: "Do I pay zakat on {label}?",
      missedWho: "Can I give zakat to {label}?",
      question: "Question {n} of {total}",
      yes: "Yes",
      no: "No",
      right: "Right",
      notQuite: "Not quite",
      next: "Next",
      seeScore: "See my score",
      yourScore: "Your score",
      score: "{score} of {total}",
      /** By score: all ten; 8 or more; 5 or more; fewer. */
      praise: {
        all: "Every one right. You know this well.",
        most: "Very good. Read the one or two you missed, and you have it.",
        half: "A good start. The answers below explain the rest.",
        start: "Everyone starts somewhere. Read the answers below, then try again.",
      },
      /** {verdict} is the answer's first word, such as “No”. */
      readWhy: "{verdict}: read why",
      again: "Play again",
      workOut: "Work out my zakat",
    },
  },

  farmPage: {
    nav: "Crops and animals",
    metaTitle: "Zakat on crops and animals: a tenth, half a tenth, and the herd tables",
    metaDescription: "Zakat for farmers: how much of your harvest to give (a tenth, or half a tenth if you paid for the water), and what your goats, sheep, cows, buffalo, or camels owe after a year. Free, with the evidence.",
    appName: "Mizan farm zakat calculator",
    eyebrow: "For farmers",
    title: "Zakat on crops and animals",
    lede: "A farm gives zakat in its own way: part of the harvest when it comes in, and an animal from a herd once a year. Type what you have and see what to give.",
    harvest: {
      title: "The harvest: a tenth, or half a tenth",
      body: "When land is watered by rain, a river, or a spring, a tenth of the harvest is given. When you water it with a pump, a well, or water you buy, it is half a tenth, because the water cost you. It is given when the crop is harvested and cleaned; no year has to pass. Most scholars ask it only on a harvest of at least five awsuq, about 653 kg of grain.",
    },
    animals: {
      title: "Animals: once a year, from the herd itself",
      body: "Sheep and goats from forty, cows and buffalo from thirty, and camels from five, once you have owned them for a full Islamic year and they graze on open land for most of it. What is given is an animal of a set age, healthy, neither the best of the herd nor the worst.",
    },
    /** {link} is `link`, a link to the calculator. */
    notCovered: {
      title: "What this page does not cover",
      body: "Animals or crops you keep to sell are trade goods: count what they would sell for in the {link}, with your cash. Herds owned in a partnership, and land you rent out or rent in, have their own rules; ask a scholar you trust.",
      link: "calculator",
    },
    /** The page's two next steps. */
    next: {
      guide: "Work out zakat on your cash and gold",
      give: "Where to give it",
    },
    faq: [
      {
        q: "Can I give money instead of the crop or the animal?",
        a: "The Hanafi school allows giving the value. The Maliki, Shafi‘i, and Hanbali schools ask for the crop or the animal itself, though many allow the value where it serves the poor better.",
      },
      {
        q: "Can I take off what I spent on seed, fertiliser, or labour?",
        a: "Most scholars say no: the lower rate for irrigated land already allows for the cost of water. Some, following Ibn ‘Abbas and Ibn ‘Umar, allow taking off debts taken for the crop. Mizan does not take anything off.",
      },
      {
        q: "Do I count the young born during the year?",
        a: "Yes. Lambs, kids, and calves born to your herd during the year are counted with their mothers, as ‘Umar instructed his collectors.",
      },
      {
        q: "What about fruit and vegetables?",
        a: "Most scholars ask zakat only on crops that are dried and stored, like grain, dates, and raisins. The Hanafi school asks it on everything the land is farmed for. Money you earn from selling fruit and vegetables joins your savings, and is counted in the calculator.",
      },
      {
        q: "How much is five awsuq?",
        a: "Five awsuq is three hundred sa‘, a measure by volume. By weight it is about 653 kg of wheat by a common modern estimate; others reckon from about 600 to 700 kg, and it varies by crop.",
      },
    ],
    /** The two questions people bring here, for the Ask page; each leads to this page. */
    ask: {
      crops: {
        q: "My harvest: crops, grain, rice, dates",
        a: "A tenth of the harvest if the land was watered by rain or a river, half a tenth if you paid for the water (a pump, a well), given at harvest once it reaches about 653 kg.",
      },
      livestock: {
        q: "My goats, sheep, cows, buffalo, or camels",
        a: "Once a year, an animal from the herd: from 40 sheep or goats, 30 cows or buffalo, or 5 camels that graze freely for most of the year. Animals you feed, or keep for work, are not counted by most scholars.",
      },
    },
    /** Above the evidence, which is in English. */
    why: {
      harvest: "Why the harvest",
      animals: "Why the animals",
    },
    /** The planner: the harvest, then the animals, each answered in pictures. */
    planner: {
      crops: "Your harvest",
      cropsHint: "Grain, rice, dates, raisins: weigh it once it is dry and cleaned.",
      howMuch: "How much did you harvest?",
      weighedIn: "Weighed in",
      kg: "kilograms (kg)",
      maund: "maund (40 kg)",
      watered: "How was the land watered?",
      /** Each way of watering: its share, and the words of the ten-sacks picture. */
      waterings: {
        rain: {
          title: "Rain, a river, or a spring",
          detail: "Water that cost you nothing to bring.",
          share: "a tenth",
          sacks: "Of every ten sacks, one is given",
        },
        irrigated: {
          title: "A pump, a well, or bought water",
          detail: "Water you paid for or worked to bring.",
          share: "half a tenth",
          sacks: "Of every ten sacks, half of one is given",
        },
        both: {
          title: "Both, about half and half",
          detail: "Some of the season by rain, some by your own water.",
          share: "three quarters of a tenth",
          sacks: "Of every ten sacks, three quarters of one is given",
        },
      },
      /** A weight: in kilograms, or in maund with kilograms after. */
      weightKg: "{kg} kg",
      weightMaund: "{maund} maund ({kg} kg)",
      /** {what} is a weight, or the animals given. In large type. */
      give: "Give {what}",
      /** {share} is the watering's share; {harvest} is the weight harvested. */
      cropDue: "That is {share} of {harvest}, given at harvest. No year needs to pass. You can give the crop itself, or (in the Hanafi school) its value.",
      belowNisab: "Below the nisab",
      /** {nisab} is in kilograms. */
      cropBelow: "{harvest} is under five awsuq, about {nisab} kg, so most scholars ask no zakat on this harvest. The Hanafi school asks {share} of any harvest, however small.",
      animals: "Your animals",
      animalsHint: "Count the ones you have owned for a full Islamic year, young ones born to them included.",
      herds: {
        sheep: "Sheep and goats",
        cattle: "Cows and buffalo",
        camels: "Camels",
      },
      /** Under sheep and goats, and under cows and buffalo. */
      together: "Counted together",
      grazing: "For most of the year, did they…",
      grazes: {
        title: "Graze on open land",
        detail: "Pasture you did not pay for.",
      },
      fed: {
        title: "Eat feed you bought or grew",
        detail: "Or work: ploughing, carrying, pulling.",
      },
      /** A herd's name and how many there are. */
      herdCount: "{herd}: {count}",
      nothingYet: "Nothing yet: zakat starts at {count}",
      table: "See the whole table",
      /** A row of a herd's table. */
      range: "{from} to {to}",
      andMore: "{from} and more",
      /** The last row of each table, for large herds. */
      beyond: {
        sheep: "1 for every 100",
        cattle: "1 tabi‘ for every 30, 1 musinnah for every 40",
        camels: "1 bint labun for every 40, 1 hiqqah for every 50",
      },
      /** Camels from 5 to 24. */
      fewCamels: "1 sheep or goat for every 5",
      healthy: "Give a healthy animal of the right age: not the best of the herd, and not an old, sick, or injured one.",
      /** **to sell** is in bold; {link} is `calculator`, a link. */
      fedNote: "Most scholars ask no zakat on animals you feed for most of the year, or keep for work; Imam Malik counts them too. Animals you keep **to sell** are trade goods instead: count what they would sell for in the {link}.",
      calculator: "calculator",
      /** What is given, by its name in the hadith ({count} is how many), and what it is. */
      given: {
        sheep: {
          count: { one: "1 sheep or goat", other: "{count} sheep or goats" } as Counted,
          what: "healthy, about a year old",
        },
        tabi: {
          count: { one: "1 tabi‘", other: "{count} tabi‘" } as Counted,
          what: "a calf in its second year, male or female",
        },
        musinnah: {
          count: { one: "1 musinnah", other: "{count} musinnah" } as Counted,
          what: "a cow in its third year",
        },
        bintMakhad: {
          count: { one: "1 bint makhad", other: "{count} bint makhad" } as Counted,
          what: "a she-camel in its second year",
        },
        bintLabun: {
          count: { one: "1 bint labun", other: "{count} bint labun" } as Counted,
          what: "a she-camel in its third year",
        },
        hiqqah: {
          count: { one: "1 hiqqah", other: "{count} hiqqah" } as Counted,
          what: "a she-camel in its fourth year",
        },
        jadhaah: {
          count: { one: "1 jadha‘ah", other: "{count} jadha‘ah" } as Counted,
          what: "a she-camel in its fifth year",
        },
      },
    },
  },

  /**
   * Money lent or borrowed (/debts): a note kept on the phone. A line with
   * `named` and `nobody` names the other person ({who}), or says the same
   * thing for someone left unnamed.
   */
  debtsPage: {
    nav: "Money I lent or borrowed",
    metaTitle: "Who owes you? Who do you owe? Write it down in seconds",
    metaDescription:
      "A private note of money lent and borrowed, as the Quran asks (2:282). Two taps and an amount, a note to send the other person, a reminder on the pay-back day. Free, no sign-up, it stays on your phone.",
    appName: "Mizan money lent and borrowed",
    eyebrow: "Money lent and borrowed",
    title: "Who owes you? Who do you owe?",
    lede: "Write it down in ten seconds, so no one forgets. It stays on your phone.",
    why: {
      title: "Why write it down?",
      body: "The longest verse in the Quran is about this: when you lend or borrow, write it down, small or large, so no one forgets and no one argues later. Families fall out over money that was never written down.",
    },
    /** {forgive} is the button's name (helper.forgive). */
    hardship: {
      title: "If they cannot pay you back",
      body: "Give them more time, and if you can, let it go. Forgiving a debt for someone in hardship is counted as charity, and it is better for you. Tap “{forgive}” and it stops counting as money owed to you.",
    },
    next: { guide: "Work out my zakat" },
    faq: [
      {
        q: "Who can see my notes?",
        a: "Only you. They stay on this phone and are never sent to Mizan. The other person sees a note only if you send it.",
      },
    ],
    helper: {
      add: "Write it down",
      owesMe: "Someone owes me",
      iOwe: "I owe someone",
      saved: "Written down.",
      sendToo: {
        named: "Send it to {who} too, so you both remember the same thing.",
        nobody: "Send it to them too, so you both remember the same thing.",
      },
      sendTo: { named: "Send it to {who}", nobody: "Send it to them" },
      amountsIn: "Amounts in {currency}.",
      change: "Change",
      staysHere: "It stays on this phone.",
      currency: "Currency",
      openTitle: "Not paid back yet",
      /** {amount} is shown in bold. */
      owedToYou: "Owed to you: {amount}",
      youOwe: "You owe: {amount}",
      settled: "Paid back or forgiven ({count})",
      owedYou: { named: "{who} owed you", nobody: "Someone owed you" },
      youOwed: { named: "You owed {who}", nobody: "You owed someone" },
      forgiven: "forgiven",
      paidBack: "paid back",
      remove: "Remove",
      removeLabel: { named: "Remove the note about {who}", nobody: "Remove this note" },
      howMuch: "How much?",
      mustType: "Type how much, for example 5000.",
      whoOwesYou: "Who owes you? (optional)",
      whoDoYouOwe: "Who do you owe? (optional)",
      whoExample: "e.g. Uncle Ahmed",
      addDate: "Add a pay-back date (optional)",
      payBy: "To be paid back by",
      cancel: "Cancel",
      owesYou: { named: "{who} owes you", nobody: "Someone owes you" },
      youOweThem: { named: "You owe {who}", nobody: "You owe someone" },
      paidOf: "{paid} paid back of {whole}",
      written: "Written {date}",
      due: "due {date}",
      wasDue: "was due {date}",
      howMuchBack: "How much was paid back?",
      save: "Save",
      verse:
        "“If the one who owes is in hardship, give him time until it eases; and to let it go as charity is better for you, if only you knew” (Quran 2:280).",
      forgiveLeft: "Forgive the {amount} left",
      notNow: "Not now",
      allBack: "All paid back",
      someBack: "Some paid back",
      forgive: "Forgive it",
      sendNote: "Send the note",
      remindOn: "Remind me on {date}",
      google: "Add the pay-back day to Google Calendar",
      /** The calendar reminder on the pay-back day; {link} opens this page. */
      reminder: {
        theyPay: { named: "{who} is due to pay you back", nobody: "Someone is due to pay you back" },
        youPay: { named: "Pay back {who}", nobody: "Pay back the money you borrowed" },
        open: "Open Mizan: {link}",
      },
      zakat: {
        title: "For your zakat",
        owedToYou: "Money you expect back ({amount}) usually counts.",
        youOwe: "Money you must pay back ({amount}) is taken off.",
        otherCurrency: "Your zakat figures are in {currency}, so add these yourself.",
        added: "Added to your zakat figures.",
        see: "See your zakat",
        use: "Use these in my zakat",
      },
      /** The note sent to the other person. It reads the same whoever sends it. */
      note: {
        lent: { named: "I lent {who} {amount} on {date}.", nobody: "I lent someone {amount} on {date}." },
        borrowed: { named: "I borrowed {amount} from {who} on {date}.", nobody: "I borrowed {amount} from someone on {date}." },
        by: "To be paid back by {date}.",
        soFar: "Paid back so far: {amount}.",
        end: "Written down so neither of us forgets (Quran 2:282).",
      },
    },
  },

  /** Gifts to keep Mizan going (/donate), shown only once DONATE_URL is set. */
  donatePage: {
    metaTitle: "Help keep Mizan free",
    metaDescription:
      "Mizan is free, with no ads and no data sold. It is kept going by gifts given as sadaqah jariyah, charity whose reward continues while people benefit.",
    eyebrow: "Support",
    title: "Help keep Mizan free",
    lede: "The Prophet ﷺ said that when a person dies, their deeds end except three: a continuing charity, knowledge that benefits, and a child who prays for them (Sahih Muslim, from Abu Hurayrah). Every year that someone works out their zakat with Mizan, and gives it to someone in need, is that kind of benefit.",
    paysTitle: "What your gift pays for",
    pays: [
      "Scholars’ review of every answer, with their names on it.",
      "Native speakers checking each of the eight languages.",
      "Hosting, so Mizan stays fast, free and without ads.",
      "Printed worksheets and posters for mosques’ zakat clinics.",
    ],
    /** {link} is the page on who may receive zakat, by its title. */
    notZakat: "This is sadaqah, not zakat. Give your zakat to people who may receive it: {link}",
    give: "Give as sadaqah jariyah",
    /** {link} is `why`, leading to the page on Mizan's independence. */
    noMoney: "Mizan takes no money from charities, mosques or advertisers. {link}",
    why: "Why it stays independent",
  },

  /** What Mizan will never do, and how it is kept going (/independence). */
  independencePage: {
    metaTitle: "Independent, and staying that way",
    metaDescription:
      "Mizan has no ads, sells no data, and takes no money from the charities or mosques it mentions. What it promises, and how it is paid for.",
    eyebrow: "Independence",
    title: "Independent, and staying that way",
    lede: "Nearly every zakat calculator belongs to someone who benefits from your answer: a charity that wants your zakat, an app that wants a subscription. Mizan wants nothing from you. These are its promises.",
    neverTitle: "What Mizan will never do",
    /** Each promise: a bold first sentence, then the rest. */
    ads: { lead: "No ads.", text: "Not on any page, not in the app, not ever." },
    /** {link} is `privacy`, leading to the privacy policy (in English). */
    data: {
      lead: "No data sold or shared.",
      text: "The calculator works in your browser and sends nothing but your currency code. An account keeps your figures for you alone. See {link}.",
    },
    privacy: "privacy",
    money: {
      lead: "No money from charities or mosques.",
      text: "Nobody pays to be mentioned, listed or recommended, and Mizan never handles a gift or takes a cut of one.",
    },
    steering: {
      lead: "No steering.",
      text: "Mizan tells you who may receive zakat; it never tells you which organisation to give it to.",
    },
    reviewTitle: "Who stands behind the answers",
    reviewed: "The rulings were reviewed by {name} on {date}.",
    notReviewed:
      "No scholar has reviewed Mizan’s rulings yet. Until one has, every answer shows the views and evidence behind it, and says plainly that it is not a fatwa.",
    /** {link} is the method page's name (common.footer.method), in English. */
    method: "{link} lists the method, its version and what changed.",
    runTitle: "Who runs it, and how it is paid for",
    /** With OPERATOR_NAME set, and without. */
    runBy: {
      named: "Mizan is run by {name}.",
      nobody: "Mizan is run by the operator of this Mizan service.",
    },
    code: "Its code is open under the AGPL-3.0 licence, so anyone can check what it does with what you type.",
    /** With DONATE_URL set, and without. */
    paidBy: {
      gifts: "Hosting, scholarly review and translation are paid for by the people who run it, and by gifts given as sadaqah jariyah.",
      own: "Hosting, scholarly review and translation are paid for by the people who run it.",
    },
  },

  nisabPage: {
    indexMetaTitle: "Nisab today: gold and silver nisab in your currency",
    indexMetaDescription:
      "Today’s zakat nisab in sixty currencies, on the silver standard (595 g) and the gold standard (85 g), from live metal prices. Updated every hour.",
    indexTitle: "Nisab today",
    indexLede:
      "The least wealth on which zakat is due, at today’s gold and silver prices. Updated every hour.",
    currencyMetaTitle: "Nisab today in {currency} ({code})",
    currencyMetaDescription:
      "Today’s zakat nisab in {currency}: {silver} on the silver standard ({silverGrams} g) and {gold} on the gold standard ({goldGrams} g). Updated every hour.",
    currencyTitle: "Nisab today in {currency}",
    silverLabel: "Silver nisab · {grams} g",
    goldLabel: "Gold nisab · {grams} g",
    localTitle: "Local practice: {country}",
    asOf: "Prices from {source}, {when}. Updated every hour; check them against your local market.",
    unavailable:
      "Live prices are unavailable right now. Try again shortly, or enter today’s prices in the calculator.",
    explainer:
      "If what you own, less debts due now, is at least the nisab you follow and you have held it for a lunar year, zakat of 2.5% is due on all of it. Many scholars recommend the silver standard because it is lower, so more people give.",
    cta: "Calculate your zakat in {code}",
    tableCurrency: "Currency",
    tableSilver: "Silver nisab",
    tableGold: "Gold nisab",
    allCurrencies: "Every currency",
    otherCurrencies: "Nisab in other currencies",
    share: "Share today’s nisab",
    shareText: "Nisab today in {currency}: {silver} on the silver standard, {gold} on the gold standard.",
  },

  faq: [
    {
      q: "What is nisab?",
      a: "Nisab is the least amount of wealth on which zakat is due. It is set by weight of precious metal: 85 grams of gold or 595 grams of silver. Its value in money moves with the metal price, so it is worked out on the day you reckon.",
    },
    {
      q: "Should I use the gold or the silver nisab?",
      a: "Both are prophetic standards, but today they are far apart in value. Many contemporary scholars and zakat bodies recommend the silver standard for cash and mixed wealth because it is lower, so more people give and more reaches those in need. Others use gold. Mizan shows both and lets you choose.",
    },
    {
      q: "What is the hawl?",
      a: "The hawl is one lunar (Hijri) year, about 354 days. Zakat is due on wealth that has stayed at or above nisab for a full hawl. Many people pick a fixed day, such as a date in Ramadan, and reckon everything they hold on that day each year.",
    },
    {
      q: "What do I pay zakat on?",
      a: "Cash, bank balances, gold and silver, shares and funds, cryptocurrency, business stock for sale, and money owed to you that you expect back. Your home, car, clothes, furniture, and other things for personal use are not counted.",
    },
    {
      q: "Is jewellery zakatable?",
      a: "Schools differ. The Hanafi school counts gold and silver jewellery, including pieces worn. The Maliki, Shafi‘i, and Hanbali schools generally exempt jewellery kept for personal adornment. Jewellery held as an investment is counted by all.",
    },
    {
      q: "How are shares and pensions treated?",
      a: "Shares bought to sell on are counted at full market value. For long-term holdings, a common modern method counts only the company’s zakatable assets per share, often estimated at around a quarter of the share price. Pensions depend on whether you can access the money; ask someone you trust.",
    },
    {
      q: "Can I deduct my debts?",
      a: "Debts due now, such as bills, credit card balances, and loan instalments that have fallen due, are commonly deducted. For long-term debts like a mortgage, many contemporary scholars deduct only what is due in the coming year, not the whole balance.",
    },
    {
      q: "Why is the rate 2.577% on a solar year?",
      a: "Zakat is 2.5% for each lunar year. A solar year is about eleven days longer, so if you reckon on a Gregorian date the rate is scaled by 365.25 / 354.367, about 2.577%, to stay fair over time.",
    },
    {
      q: "Calculator or free account: what’s the difference?",
      a: "The calculator works out this year’s zakat in a few minutes, with no account; your figures stay in your browser. A free account keeps the whole year: it remembers when your year began, tells you when zakat is due, records what you give, and keeps your figures safe on any device. Start with the calculator; you can turn it into a ledger at any time.",
    },
    {
      q: "Is what I type saved or sent anywhere?",
      a: "The calculator runs in your browser. Your figures stay in this browser’s storage so a refresh does not lose them, and you can clear them at any time. The only thing sent to Mizan is your currency code, to look up today’s metal prices.",
    },
  ],
};

/** Every string a translation must provide, with the same structure. */
type Shape<T> = T extends string
  ? string
  : T extends undefined
    ? undefined
    : T extends readonly (infer U)[]
    ? Shape<U>[]
    : { [K in keyof T]: Shape<T[K]> };

export type Messages = Shape<typeof en>;

export default en satisfies Messages;
