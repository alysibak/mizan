/**
 * The signed-in account's words, in English. Every other language has a file
 * beside this one with the same keys (the type makes sure of it).
 *
 * `{name}` in a line is filled in from the page; keep it as it is.
 */
/** A counted line: "one" and "other", and the forms some languages add (Arabic has six). */
export type Plural = { one: string; other: string } & Partial<Record<"zero" | "two" | "few" | "many", string>>;

const app = {
  common: {
    save: "Save",
    saving: "Saving…",
    cancel: "Cancel",
    back: "Back",
    continue: "Continue",
    change: "Change",
    close: "Close",
    oneMoment: "One moment…",
    couldNotSave: "Could not save",
    /** Above a part of the account that has not been translated yet. */
    englishOnly: "This part is in English for now.",
    /** The language menu on the sign-in pages and setup. */
    language: "Language",
    dismiss: "Dismiss",
    /** An Islamic date: day, month name, year. */
    hijriDate: "{day} {month} {year} AH",
  },

  /**
   * What the server says when something is refused, in English, and what to
   * show instead. The keys are the server's exact words.
   */
  errors: {
    "Could not reach Mizan. Check your connection and try again.":
      "Could not reach Mizan. Check your connection and try again.",
    "Something went wrong. Please try again.": "Something went wrong. Please try again.",
    "Please try again.": "Please try again.",
    "Invalid input": "Something in the form is not right. Check it and try again.",
    "Email or password is incorrect": "Email or password is incorrect",
    "An account with this email already exists": "An account with this email already exists",
    "That took too long. Sign in again.": "That took too long. Sign in again.",
    "That code is not right. Check the time on your phone and try again.":
      "That code is not right. Check the time on your phone and try again.",
    "This link has expired or was already used. Ask for a new one.":
      "This link has expired or was already used. Ask for a new one.",
    "Check the code and try again.": "Check the code and try again.",
    "Enter your name": "Enter your name",
    "Enter a valid email": "Enter a valid email",
    "Enter your password": "Enter your password",
    "Use at least 8 characters": "Use at least 8 characters",
    "Use at most 72 characters": "Use at most 72 characters",
    "Enter your recovery code": "Enter your recovery code",
    "Enter the 6-digit code from your app": "Enter the 6-digit code from your app",
    "Enter a gold price": "Enter a gold price",
    "Enter a silver price": "Enter a silver price",
    "Enter the amount": "Enter the amount",
    "Enter the value": "Enter the value",
    "Enter an amount greater than zero": "Enter an amount greater than zero",
    "Amount cannot be negative": "Amount cannot be negative",
    "That amount is too large": "That amount is too large",
    "That figure is too large": "That figure is too large",
    "Give this asset a name": "Give it a name",
    "Name this liability": "Give the debt a name",
    "Use a real date (YYYY-MM-DD)": "Use a real date",
    "Use a three-letter currency code": "Choose a currency",
    "Enter the exchange rate": "Enter the exchange rate",
    "Use a portion from 0 to 1": "Use a share from 0% to 100%",
    "Set a hawl start in settings first.": "Set the day your zakat year started in Settings first.",
    "That day has not happened yet.": "That day has not happened yet.",
    "This zakat year has not ended yet. Start the next one on its zakat day.":
      "This zakat year has not ended yet. Start the next one on its zakat day.",
    "The demo is not set up on this server.": "The demo is not set up here.",
    "There is no demo on this server.": "The demo is not set up here.",
    "The demo is read-only. Make a free account to keep your own.":
      "The demo is read-only. Make a free account to keep your own.",
    "Not found": "That is no longer there. Reload the page and try again.",
    Unauthorized: "You are signed out. Sign in again.",
    "That email and recovery code do not match": "That email and recovery code do not match",
    "The email could not be sent. Try again later.": "The email could not be sent. Try again later.",
    "This server does not send email.": "This server does not send email.",
    "This link is incomplete": "This link is incomplete",
    "Your current password is not right": "Your current password is not right",
    "That password is not right": "That password is not right",
    "No free rate source answered. Enter the rate by hand.":
      "We could not get the exchange rate. Enter it yourself.",
    "Choose a currency.": "Choose a currency.",
    "Use a three-letter currency": "Choose a currency",
    "Use three-letter currency codes": "Choose a currency",
    "Nothing to import": "There is nothing to bring in.",
    "That could not be read.": "That could not be read.",
    "Reminders are not set up here.": "Reminders are not set up here.",
    "A free price source was unavailable. Enter prices by hand.": "We could not get today’s prices. Enter them yourself.",
    "This file is not a Mizan backup, or it is larger than 8 MB.": "This file is not a Mizan backup, or it is larger than 8 MB.",
    "This file is not a Mizan backup.": "This file is not a Mizan backup.",
    "A frozen year in this backup is damaged.": "A year kept in this backup is damaged.",
  },
  /** "Too many attempts…", with the minutes to wait. */
  tooMany: "Too many tries. Wait {minutes} minutes, then try again.",

  nav: {
    home: "Home",
    assets: "What I own",
    zakat: "Zakat",
    give: "Give",
    settings: "Settings",
    visitors: "Visitors",
    howItWorks: "How it works",
    privacy: "Privacy",
    terms: "Terms",
    questions: "Questions",
    about: "About Mizan",
    signOut: "Sign out",
    /** When signing out fails: under the reason. */
    stillSignedIn: "You are still signed in.",
    couldNotSignOut: "Could not sign out",
  },

  /** Page names for the browser tab and for screen readers, where no other words already name the page. */
  titles: {
    add: "Add to what I own",
    year: "Your zakat year",
  },

  demo: {
    exploring: "You are exploring the demo.",
    lookAround: "Look around freely; changes are not saved.",
    makeOwn: "Make my own account",
    tryIt: "Try a demo account",
    opening: "Opening the demo…",
    unavailable: "The demo is unavailable.",
  },

  password: {
    show: "Show",
    hide: "Hide",
    showLabel: "Show password",
    hideLabel: "Hide password",
  },

  login: {
    metaTitle: "Sign in",
    title: "Welcome back",
    loading: "Loading…",
    email: "Email",
    password: "Password",
    signIn: "Sign in",
    signingIn: "Signing in…",
    checking: "Checking…",
    forgot: "Forgot your password?",
    newHere: "New here? Make an account",
    code: "Code from your authenticator app",
    /** {link} is a link with the words of useRecovery. */
    lostPhone: "Lost the phone with your app? {link}.",
    useRecovery: "Use your recovery code",
    justReset: "Password changed. Sign in with it and the code from your authenticator app.",
    failed: "Could not sign in",
    googleFailed: "Could not sign in with Google. Try again, or use your email.",
    googleTaken: "This email is joined to a different Google account. Sign in with your email and password.",
    googleBusy: "Too many tries. Wait a few minutes, then try again.",
    google: "Continue with Google",
    orEmail: "Or with your email",
  },

  register: {
    metaTitle: "Create your free account",
    title: "Make your free account",
    private: "Private. No ads, no bank linking.",
    fromCalculator: "Your figures come with you.",
    useEmail: "Use your email instead",
    already: "Already have an account?",
    signIn: "Sign in",
    name: "Name",
    email: "Email",
    password: "Password",
    atLeast: "At least 8 characters.",
    making: "Making it…",
    make: "Make my account",
    /** {terms} and {privacy} are links with the two words below. */
    agree: "By creating an account you agree to the {terms} and {privacy}.",
    terms: "terms",
    privacyPolicy: "privacy policy",
    failed: "Could not create your account",
  },

  forgot: {
    title: "Reset your password",
    linkIntro: "If you confirmed your email in Settings, we can send a link to it.",
    linkSent:
      "If that address belongs to an account with a confirmed email, a link is on its way. It works once, for 30 minutes. Check your spam folder too.",
    email: "Email",
    sending: "Sending…",
    emailMe: "Email me a link",
    couldNotSend: "Could not send a link",
    orCode: "Or use your recovery code",
    codeIntro: "The code you saved from Settings works without email. It works once.",
    codeOnly:
      "Use the recovery code you saved from Settings. This server sends no email, so the code is the only way back in without your password. It works once.",
    code: "Recovery code",
    newPassword: "New password",
    confirm: "Confirm new password",
    noMatch: "The new passwords do not match.",
    resetting: "Resetting…",
    reset: "Reset password",
    couldNotReset: "Could not reset your password",
    noCodeNoEmail: "No recovery code and no confirmed email?",
    noCode: "No recovery code?",
    selfHosted:
      "If you run your own Mizan, whoever manages the server can reset the password; otherwise the account cannot be recovered.",
    backToSignIn: "Back to sign in",
  },

  reset: {
    title: "Choose a new password",
    twoStep: "Saving it signs out every device. Then sign in with it and the code from your authenticator app.",
    oneStep: "Saving it signs out every other device and signs you in here.",
    expired: "This link has expired or was already used. Links work once, for 30 minutes.",
    askNew: "Ask for a new link",
    newPassword: "New password",
    confirm: "Confirm new password",
    noMatch: "The new passwords do not match.",
    set: "Set new password",
  },

  // The page an emailed confirmation link opens: one tap confirms.
  confirmEmail: {
    title: "Confirm your email",
    lead: "Tap the button to confirm this address is yours.",
    button: "Confirm my email",
    done: "Your email is confirmed.",
    expired: "This link has expired or was already used. Ask for a new one in Settings.",
    toSettings: "Open Settings",
    couldNot: "Could not confirm your email. Try again.",
  },

  begin: {
    metaTitle: "Set up your account",
    title: "{name}, let’s set up your account",
    stepOf: "Step {n} of {total}",
    amountsIn: "Amounts in {currency}",
    currencyLabel: "The money you count in",
    gettingPrices: "Getting today’s gold and silver prices…",
    todaysPrices: "Today’s prices: gold {gold}, silver {silver} a gram",
    pricesFailed: "We could not get today’s prices. Enter the price of a gram, as your jeweller says.",
    goldGram: "Gold, a gram ({currency})",
    silverGram: "Silver, a gram ({currency})",
    needPrices: "Enter today’s gold and silver prices for a gram, so Mizan knows the minimum (nisab).",
    fromMy: "From My zakat: your zakat day, {date}.",
    mostPeople: "Most people use 1 Ramadan.",
    dayStarted: "The day it started",
    nextDay: "Your next zakat day: about {date}.",
    dayCame: "Your zakat day has come: it was about {date}.",
    setLater: "I’ll set the day later",
    haveTitle: "What do you have?",
    fromCalculator: "From your calculator",
    given: { one: "Zakat already given (1 payment)", other: "Zakat already given ({count} payments)" } as Plural,
    otherCurrency:
      "These were entered in {from}; your account uses {to}. Bring them in, then correct the figures on What I own.",
    bringIn: "Bring these in and finish",
    addElse: "Add something else instead",
    skip: "Skip for now",
    startWithOne: "Start with one thing.",
    whatItIs: "What it is",
    howMuch: "How much ({currency})",
    nameIt: "Name it (optional)",
    addFinish: "Add and finish",
    enterHowMuch: "Enter how much, or tap “Skip for now”.",
    debtsNow: "Debts due now",
    couldNotBringHoldings: "Could not bring in your holdings",
    couldNotAddDebts: "Could not add your debts",
    couldNotBringGiven: "Could not bring in what you have given",
    couldNotAdd: "Could not add it",
    couldNotFinish: "Could not finish setup",
  },

  settings: {
    title: "Settings",
    language: "Language",
    languageHelp: "Your account is shown in this language on every phone and computer you sign in on.",
    couldNotChange: "Could not change the language",
    saved: "Saved.",
    couldNotSave: "Could not save settings",
    day: {
      began: "Your year began {date}",
      notSet: "Not set yet",
      intro: "Zakat is due a lunar year after the day you first had the minimum (nisab). Not sure? Many people keep 1 Ramadan.",
      label: "Your zakat year began on",
      calendar: "Islamic calendar",
      calendars: {
        tabular: "Worked out (used in most places)",
        umalqura: "Saudi calendar (Umm al-Qura)",
      },
      calendarHelp: "Either may be a day off from the moon where you live.",
      save: "Save zakat day",
    },
    prices: {
      title: "Gold and silver prices",
      now: "Gold {gold}, silver {silver} a gram",
      intro: "The minimum (nisab) is a weight of gold or silver, so it moves with their prices.",
      lastSaved: "Last saved {date}. Check them at least every {days} days.",
      notSaved: "Not saved yet. Check them before you trust the minimum (nisab).",
      old: { one: "These are {count} day old.", other: "These are {count} days old." } as Plural,
      starting: "These are only starting figures, not today’s prices.",
      lookingUp: "Looking up…",
      getToday: "Get today’s prices in {currency}",
      /** {source} is the name of a website, such as gold-api.com. */
      suggested: "Suggested from {source} ({date}). Review, then save. Nothing changes until you save.",
      couldNotSuggest: "We could not get today’s prices. Enter them yourself.",
      byGold: "Minimum by gold: {amount}",
      bySilver: "Minimum by silver: {amount}",
      stillRight: "These prices are still right",
      save: "Save prices",
    },
    counted: {
      title: "How zakat is counted",
      /** Under the title: the currency's code, what sets the minimum, and the madhhab. */
      now: {
        gold: "{currency} · minimum by gold · {madhhab}",
        silver: "{currency} · minimum by silver · {madhhab}",
      },
      money: "Your money",
      notConverted: "Amounts are not converted, only labelled.",
      nisabBy: "The minimum (nisab) is set by",
      nisab: {
        silver: "Silver ({weight}): a lower minimum",
        gold: "Gold ({weight}): a higher minimum",
      },
      nisabHelp: "Not sure? Leave it on silver: many scholars advise it, as it is better for the poor.",
      yearBy: "Count the year by",
      year: {
        lunar: "The lunar (Hijri) year: {rate}",
        solar: "The solar year: about {rate}",
      },
      yearHelp: "Most people use the lunar year. A solar year is 11 days longer, so its rate is a little higher to make up for it. That is a modern adjustment, not a separate rate from the Prophet ﷺ.",
      madhhab: "Your madhhab (it changes how jewellery is counted)",
      /** The names in the list. The English ones are MADHHAB_LABELS in madhhab.ts (a test keeps them the same). */
      madhhabs: {
        general: "General / undecided",
        hanafi: "Hanafi",
        maliki: "Maliki",
        shafii: "Shafi'i",
        hanbali: "Hanbali",
      },
      /** Under the list, for the madhhab chosen: Maliki, Shafi'i and Hanbali share "others". */
      jewellery: {
        general: "Jewellery you wear is not counted unless you say so. Ask someone you trust about anything you are unsure of.",
        hanafi: "Jewellery you wear is counted, as the Hanafi madhhab usually holds.",
        others: "Jewellery you wear is not counted, as this madhhab usually holds.",
      },
      notShares: "It does not change shares or pensions. Things you already added keep their part that counts until you change them.",
      save: "Save these",
    },
    reminders: {
      title: "Reminders and backup",
      now: "Your calendar, and a copy of your figures",
    },
    account: "Account",
    /** In English this opens How it works (/method). The other languages open the translated Where this comes from page (/sources), so name that page. */
    methodLink: "How Mizan works it out",
    calendar: {
      title: "Your zakat day in your calendar",
      body: "Add it to your phone’s calendar: it shows your zakat day, with a reminder the day before, and moves when you start the next year. The link holds only the date, never amounts, but keep it private.",
      yourLink: "Your link (shown once):",
      subscribe: "Subscribe on this device",
      copy: "Copy link",
      newLink: "Make a new link",
      turnOn: "Turn on calendar reminders",
      turnOff: "Turn off",
      on: "Reminders are on. A new link stops the old one working.",
      couldNotMake: "Could not make a link",
      couldNotTurnOff: "Could not turn it off",
      /** On a computer: Google Calendar adds the feed from its link. */
      google: "Add to Google Calendar",
      /** On Android, where Google Calendar's app cannot add it. */
      androidHow: "Google Calendar adds a calendar from a link only on a computer. Copy the link, open Google Calendar on a computer, click + beside “Other calendars” and choose “From URL”. It then shows on this phone too.",
    },
    backup: {
      title: "Take your figures with you",
      body: "One file with everything: what you own, your debts, what you gave, the years you kept, and your settings. Keep it somewhere safe; it does not need this website to stay up.",
      download: "Download backup",
      restore: "Restore from file",
      confirm: "This replaces what you own, your debts, what you gave and your settings with the file. Continue?",
      couldNotRestore: "Could not restore this file",
      /** {error} is what went wrong, as a sentence. */
      unchanged: "{error} Nothing was changed.",
      /** Each part is one of the counts below. */
      restored: "Restored {assets}, {debts}, {gifts}.",
      restoredYears: "Restored {assets}, {debts}, {gifts}, {years}.",
      counts: {
        assets: { one: "{count} thing you own", other: "{count} things you own" } as Plural,
        debts: { one: "{count} debt", other: "{count} debts" } as Plural,
        gifts: { one: "{count} gift", other: "{count} gifts" } as Plural,
        years: { one: "{count} kept year", other: "{count} kept years" } as Plural,
      },
    },
  },

  /** Home: the account's first page. */
  home: {
    checklist: {
      pricesAgain: "Check gold and silver prices again",
      pricesToday: "Check today’s gold and silver prices",
      codeOrEmail: "Confirm your email, or save a code in case you forget your password",
      code: "Save a code in case you forget your password",
    },
    dueAfterYear: "Due one lunar year after you first had the minimum (nisab). Set that day, and Mizan will tell you when.",
    nothingYet: "Nothing added yet",
    allGiven: "You have given all of this year’s zakat.",
    addIntro: "Add your savings, cash and gold, and Mizan works out your zakat.",
    addOwn: "Add what I own",
    setDay: "Set my zakat day",
    closeIntro: "Close the year: Mizan keeps a copy and starts counting the next one.",
    desk: "Mosque desk: {name}",
    deskWhat: "Needs, payments to confirm, and reports",
    dayTitle: "Your zakat day",
    setIt: "Set it",
    hasCome: "It has come",
    daysLeft: { one: "{count} day left", other: "{count} days left" } as Plural,
    notSet: "Not set yet.",
    remind: "Remind me on my zakat day",
    whenComes: "When your zakat day comes",
    stepByStep: "Close the year, step by step",
    stepsIntro: "Check for anything you forgot, give your zakat, then close the year.",
    start: "Start",
    lastStep: "Go to the last step",
    everythingElse: "Everything else",
    /** The rest of Mizan, on tiles. Other languages show only the pages translated into them. */
    more: {
      fitr: "Zakat al-Fitr",
      missed: "Years I did not pay",
      who: "Who can receive zakat",
      interest: "Interest from a bank",
      fasts: "Fasts I missed",
      ask: "Ask a question",
      debts: "Money lent and borrowed",
    },
    /** The night panel at the top of Home: this year's zakat, what is given, and the year. */
    hero: {
      thisYear: "Zakat this year",
      soFar: "Zakat this year, so far",
      estimate: "Zakat this year, an estimate",
      nothingDue: "Nothing due",
      given: "Given {amount}",
      noneGiven: "Nothing given yet",
      toGive: "{amount} to give",
      note: "Note a gift",
      today: "Your zakat day is today",
      ago: { one: "Your zakat day was {count} day ago", other: "Your zakat day was {count} days ago" } as Plural,
      noDay: "Your zakat day is not set yet.",
    },
    /** What counts against the minimum, under the night panel. */
    balance: {
      above: "Above the nisab",
      below: "Below the nisab: no zakat due yet",
      counts: "What counts",
      /** {standard} is the word for silver or gold, under scale. */
      nisab: "Nisab ({standard})",
    },
    /** What you own, summed by kind. */
    own: {
      title: "What you own",
      cash: "Cash and bank",
      metals: "Gold and silver",
      investments: "Shares and funds",
      owed: "Owed to you",
      business: "Business",
      other: "Something else",
      debts: "Debts",
      of: "of {amount}",
      update: "Update your figures",
      /** Under What you own when no figure has been entered or confirmed for three months; {ago} is "4 months ago". */
      stale: "You last updated your figures {ago}.",
    },
  },

  notices: {
    pricesFailed: "Today’s prices could not be fetched. Try again shortly, or type them in yourself.",
    pricesNotSaved: "Could not save today’s prices.",
    ready: "Ready",
    setUp: "You are set up.",
    addElse: "Add anything else you own, such as cash at home or gold. Mizan adds it up.",
    addSavings: "Add your savings, cash and gold. Mizan works out your zakat.",
    addMore: "Add more",
    updateTitle: "Update gold and silver prices",
    getTitle: "Get today’s gold and silver prices",
    agedBody: "The prices Mizan has are from {days} days ago. Prices move, and so does the minimum (nisab).",
    neededBody: "The minimum (nisab) is a weight of gold or silver, so Mizan needs today’s prices to know it.",
    getting: "Getting today’s prices…",
    useToday: "Use today’s prices",
    typeThem: "Type them in myself",
    notNow: "Not now",
    gettingStarted: "Getting started",
    left: { one: "{count} thing left to do", other: "{count} things left to do" } as Plural,
    installPitch: "Put Mizan on your home screen, so it opens like an app. No app store needed.",
  },

  /** Putting Mizan on the home screen. {share}, {add} and {install} are the buttons, named as the phone shows them. */
  install: {
    title: "On your home screen",
    install: "Install Mizan",
    ios: "In Safari, tap {share}, then {add}.",
    browser: "In your browser menu, choose {install} or {add}.",
    share: "Share",
    addHome: "Add to Home Screen",
    installWord: "Install",
    showMe: "Show me how, with pictures →",
  },

  letter: {
    title: "Your note from last year",
    written: "Written {date}",
    open: "Open last year’s copy",
  },

  /** The next step for the year, wherever it is shown. */
  cycle: {
    setPrices: "Set today’s gold and silver prices",
    seeYear: "See this year’s zakat",
    gave: "I gave {amount} zakat",
    nextYear: "Start next year’s count",
    print: "Print this year",
    close: "Close this year",
  },

  /** The balance: what counts against the minimum. */
  scale: {
    silver: "silver",
    gold: "gold",
  },

  estimate: {
    text: "Mizan adds up what you enter. For your own case, ask someone of knowledge you trust.",
    how: "How it works",
  },

  /** Figures worked out on the public pages, kept on this phone. */
  fromPhone: {
    notice: "You have figures on this phone from the calculator or My zakat. Add them to your account.",
    addedBelow: "Added. You will find them in the list below.",
    addedWorking: "Added. Working out your zakat…",
    added: "Added.",
    givenTo: "Zakat given to {to} on {date}",
    given: "Zakat given on {date}",
    couldNotHoldings: "Could not add your holdings",
    couldNotDebts: "Could not add your debts",
    couldNotGiven: "Could not add what you have given",
    removeConfirm: "Remove these figures from this phone? Your account is not changed.",
    homeTitle: "You worked these out on this phone",
    title: "From this phone",
    homeIntro: "Add them to your account, and Mizan keeps them and works out your zakat. Untick anything that is not right.",
    intro: "You worked these out on the calculator or noted them in My zakat. Untick anything your account already has, then add the rest.",
    /** {calculator} is a link with the word below. */
    otherCurrency: "These are in {from}, and your account counts in {to}. Open the {calculator}, choose {to}, and check the amounts first.",
    calculator: "calculator",
    adding: "Adding…",
    addAll: "Add them to my account",
    addTicked: "Add the {count} ticked",
    remove: "Remove from this phone",
    addInstead: "Add what I own instead",
  },

  /** What I own: holdings and debts. */
  assets: {
    title: "What you own",
    remove: "Remove “{label}”",
    removeAsset: "Remove “{label}” from what you own?",
    removeDebt: "Remove “{label}” debt?",
    couldNotRemove: "Could not remove “{label}”",
    notCounted: "not counted",
    reminderOn: "reminder {date}",
    counted: "{amount} counted",
    /** When the figure was last typed or confirmed. {when} is "3 days ago", "yesterday", "today"… in the account's language. */
    updated: "Updated {when}",
    /** Under a group of debts when only some are taken off. */
    takenOffAmount: "{amount} taken off",
    /** The line under the tiles of "What is it?" for adding a debt. */
    debtTile: "A debt you owe",
    /** One quiet line at the top of What I own after a change. */
    done: {
      added: "Added “{label}”",
      saved: "Saved",
      removed: "Removed",
      updated: { one: "{count} figure up to date", other: "{count} figures up to date" } as Plural,
      /** Under "4 figures up to date": a total before and now, "$28,300 → $29,500". The arrow points the way the language reads. */
      change: "{from} → {to}",
    },
    /** The line of what you own across the zakat year, on What I own. */
    trend: {
      /** Read out for the line: "$28,300 on 18 Jan 2026, $37,520.52 today". */
      summary: "{start} on {from}, {now} today",
      /** Opens the same as a list, newest first. */
      changes: "Each change",
      today: "Today",
      /** Beside a holding's name in a change, how it moved the whole ("Gold coins · new price"). */
      added: "added",
      removed: "removed",
      /** Weighed gold or silver, moved by a new price per gram. */
      price: "new price",
      /** Money in another currency, moved by a new exchange rate. */
      rate: "new rate",
      /** The rest of a long change, in one line with what they came to. */
      more: { one: "{count} more", other: "{count} more" } as Plural,
    },
    /** Update your figures: one line of What I own a screen. */
    update: {
      /** {n} is this line's place in the list, {total} how many there are. */
      of: "{n} of {total}",
      finish: "Finish",
      before: "Last time",
      today: "Amount today ({currency})",
      gramsToday: "Weight today, in grams",
      same: "Same as before",
      skip: "Skip",
      everything: "Change its name or other details",
      invalid: "Enter an amount of zero or more.",
    },
    weight: {
      gold: "{grams} g × {purity}% gold",
      silver: "{grams} g × {purity}% silver",
    },
    forgive: "Someone cannot pay you back? {link}, and it stops counting for zakat.",
    forgiveLink: "Forgive the debt",
    debtsIntro: "Bills and payments due soon are taken off what counts.",
    longLoan: "A long loan, like a mortgage?",
    longLoanBody: "Scholars differ on long loans. Many take off only this month’s payment. Untick “{takeOff}” for the rest if that is what you follow.",
    takenOff: "Taken off",
    notTakenOff: "Not taken off",
    whatItIs: "What it is",
    debtPlaceholder: "e.g. Credit card bill",
    amount: "Amount",
    takeOff: "Take it off",
    add: "Add",
    couldNotSaveDebt: "Could not save this debt",
    couldNotAddDebt: "Could not add this debt",
    whatIsIt: "What is it?",
    whatKind: "What kind",
    nameIt: "Name it",
    namePlaceholder: "e.g. My savings account",
    byWeight: {
      gold: "Value by weight, at today’s gold price",
      silver: "Value by weight, at today’s silver price",
    },
    grams: "Grams",
    purity: "Purity (22 carat is 0.916)",
    sterling: "Sterling (925)",
    metal: "Metal",
    metals: {
      gold: "Gold",
      silver: "Silver",
    },
    perGram: "{price} a gram → {value}. It changes when you update prices in Settings.",
    setPriceFirst: {
      gold: "Set a gold price in Settings first.",
      silver: "Set a silver price in Settings first.",
    },
    priceNeeded: {
      gold: "Set a gold price in settings before valuing by weight.",
      silver: "Set a silver price in settings before valuing by weight.",
    },
    weightNeeded: "Enter the weight in grams and a purity above zero.",
    foreign: "Held in another currency",
    currency: "Currency",
    amountIn: "Amount ({currency})",
    lookUpRate: "Look up the rate",
    countsAs: "Counts as {amount}.",
    rateHint: "Use the rate you would really get, and update it on your zakat day.",
    rateByHand: "Enter the rate by hand.",
    /** {source} is where the rate came from, and its date. */
    rateFrom: "From {source}. Check it against your bank's rate.",
    freeSource: "a free source",
    rateNeeded: "Enter how many {currency} one {foreign} is worth.",
    receivablesHint: "Not sure you will be paid back? Lower the part that counts: many count it only once it is paid.",
    businessHint: "Use what the goods would sell for today, not what you paid.",
    portion: "Part that counts (1 = all, 0.5 = half)",
    noteOrDate: "Add a note or a reminder date (optional)",
    reminderDate: "Reminder date",
    reminderHelp: "Only a reminder, such as for money that came in later. Your zakat is still worked out on your zakat day.",
    note: "Note",
    notePlaceholder: "e.g. inherited",
    addIt: "Add it",
    couldNotSaveThis: "Could not save this",
    couldNotAddThis: "Could not add this",
    groups: {
      liquid: "Money",
      metals: "Gold and silver",
      investments: "Shares and savings plans",
      business: "Business",
      other: "Something else",
    },
    /** The kinds of holding. English must match src/lib/categories.ts (a test checks). */
    categories: {
      cash: "Cash in hand",
      bank: "Money in the bank",
      gold: "Gold coins and bars",
      silver: "Silver coins and bars",
      jewellery: "Jewellery you wear",
      stocks_trading: "Shares you trade",
      stocks_longterm: "Shares you keep",
      crypto: "Cryptocurrency",
      business_inventory: "Goods for sale",
      receivables: "Money owed to you",
      pension: "Pension",
      other: "Something else",
    },
    /** What each kind counts as, in plain words. English must match src/lib/categories.ts. */
    notes: {
      cash: "Cash counts in full.",
      bank: "Money in the bank counts in full. Any interest is not yours to keep: give it away separately, and do not count it here.",
      gold: "Gold you keep as savings counts in full, at today’s price.",
      silver: "Silver you keep as savings counts in full, at today’s price.",
      stocks_trading: "Shares bought to sell again count in full, at today’s price.",
      stocks_longterm: "For shares you keep for the long run, many count about 25 to 40 percent of today’s value. This is a modern rule of thumb: change it to what you follow, or to the figure your fund publishes.",
      crypto: "Most count crypto in full, at today’s price, like money.",
      business_inventory: "Goods you sell count at what they would sell for today, not what you paid.",
      receivables: "Money you expect to get back usually counts now. If you are not sure you will be paid, many count it only once it is paid: lower the part that counts.",
      pension: "Scholars differ. If you cannot take the money out yet, some say zakat waits until you can. Set the part that counts to what you follow.",
      other: "For anything not listed. Set the part that counts yourself.",
    },
    /** Jewellery you wear, by madhhab (chosen in Settings). English must match src/lib/madhhab.ts. */
    jewellery: {
      general: "The madhhabs differ on jewellery you wear. It is not counted unless you choose your madhhab in Settings or set the part that counts yourself.",
      hanafi: "The Hanafi madhhab usually counts gold and silver jewellery, even pieces you wear. Check for your own case.",
      maliki: "The Maliki madhhab usually does not count jewellery you wear. Put gold kept as savings under Gold coins and bars.",
      shafii: "The Shafi'i madhhab usually does not count jewellery you wear. Put gold kept as savings under Gold coins and bars.",
      hanbali: "The Hanbali madhhab usually does not count jewellery you wear. Put gold kept as savings under Gold coins and bars.",
    },
  },

  /** Zakat: how the zakat is worked out, step by step. */
  zakat: {
    title: "How your zakat is worked out",
    /** {settings} is a link to Settings. One line for each way of counting. */
    intro: {
      goldLunar: "The minimum (nisab) is set by gold, and the year is counted by the lunar calendar. You can change both in {settings}.",
      goldSolar: "The minimum (nisab) is set by gold, and the year is counted by the solar calendar. You can change both in {settings}.",
      silverLunar: "The minimum (nisab) is set by silver, and the year is counted by the lunar calendar. You can change both in {settings}.",
      silverSolar: "The minimum (nisab) is set by silver, and the year is counted by the solar calendar. You can change both in {settings}.",
    },
    emptyBody: "Add what you own first, and the working shows here.",
    emptyButton: "Add what I own",
    step1: "1. What counts for zakat",
    portionOf: "{percent} of {amount}",
    allCounts: "All that counts",
    step2: "2. Take off debts you owe",
    debtsTakenOff: "Debts taken off",
    afterDebts: "What counts, after debts",
    noDebts: "None added, so nothing is taken off.",
    addDebt: "Add a debt",
    step3: "3. Is it more than the minimum (nisab)?",
    byGold: "Minimum by gold ({weight})",
    bySilver: "Minimum by silver ({weight})",
    grams: "{grams} g",
    /** Where nisab is reckoned by the tola (rupees and taka). */
    tolas: "{tolas} tola, {grams} g",
    theOneYouUse: "The one you use",
    due: "4. Zakat due",
    soFar: "4. Your zakat, so far",
    /** The working: what counts × the rate. */
    formula: {
      lunar: "{net} × {rate} (lunar year).",
      solar: "{net} × {rate} (solar year).",
    },
    phase: {
      unverified: "Check today’s gold and silver prices first.",
      below_nisab: "Below the minimum (nisab).",
      payable: "Due now.",
      noDay: "An estimate: set your zakat day to know when it is due.",
      notYet: "An estimate: not due until your zakat day.",
    },
    daysAway: { one: "Your zakat day is {count} day away.", other: "Your zakat day is {count} days away." } as Plural,
    stillToGive: "{amount} still to give this year.",
    noneDue: "No zakat due",
    belowTitle: "Below the minimum (nisab)",
    short: {
      gold: "What counts is {amount} short of the minimum by gold.",
      silver: "What counts is {amount} short of the minimum by silver.",
    },
    /** {link} is methodLink, a link. */
    estimate: "This is an estimate to help you plan. Rulings differ on long-term investments, retirement funds, and debt. {link}. For your specific situation, consult a qualified scholar.",
    /** In English this opens How it works (/method). The other languages open the translated Where this comes from page (/sources), so name that page. */
    methodLink: "How it works",
  },

  /** This year's zakat: the year's figures, the zakat day, and closing the year. */
  year: {
    /** Under the title, for the madhhab chosen in Settings. */
    countedWay: {
      hanafi: "Counted the Hanafi way.",
      maliki: "Counted the Maliki way.",
      shafii: "Counted the Shafi'i way.",
      hanbali: "Counted the Hanbali way.",
    },
    newYearStarts: "Your next zakat year starts {date}.",
    /** {kept} is the name of the list of years kept (kept, below). */
    newYearKept: "Last year’s copy is kept below, under “{kept}”. Open it to print it.",
    allGiven: "All given",
    nisabBy: {
      gold: "The minimum (nisab, by gold)",
      silver: "The minimum (nisab, by silver)",
    },
    stillToGive: "Still to give",
    /** Which zakat you noted counts toward this year. label is shown beside what you gave. */
    window: {
      label: {
        hawl: "This zakat year",
        gregorian: "This calendar year",
      },
      hawl: "Counts the zakat you noted from {start} to {end}.",
      carried: "Zakat noted up to {date} was counted toward the year you saved before this one.",
      gregorian: "Your zakat day is not set yet, so the zakat you noted is counted from January to December.",
    },
    howWorked: "How it is worked out",
    changeIt: "Change it",
    /** {start} is an Islamic date, {due} a day. */
    dayBody: "Your zakat year began {start}. It is due on {due}, if you still have more than the minimum (nisab) then. The moon where you live may move it by a day.",
    remindersTitle: "Reminder dates",
    remindersBody: "Dates you put on some of the things you own. They are reminders only: your zakat is still worked out on your zakat day.",
    /** {date} is an Islamic date. */
    dueOn: "Due {date}",
    /** {page} is the name of What I own. */
    changeThem: "Change them on “{page}”",
    closeTitle: "Close the year",
    /** {link} is stepByStep, a link. */
    closeBody: "Once you have given your zakat, close the year: Mizan keeps a copy of this year’s figures and starts counting the next. You can add a note to read next year. {link}",
    stepByStep: "Do it step by step",
    kept: "Years you kept",
    /** Under a kept year's name: the day it was kept. */
    keptOn: "Kept {date}",
    /** The name a kept copy gets, unless it is changed. */
    copyName: {
      hawl: "Zakat year from {date}",
      gregorian: "Zakat {year}",
    },
    /** Closing the year in order: give, close the year, print. */
    steps: {
      give: "Give",
      close: "Close the year",
      print: "Print",
    },
    keepCopy: "Keep a copy of this year",
    closeHelp: "Keeps a copy of this year’s figures and starts counting the next year from {date}.",
    keepHelp: "Saves today’s figures, with a note to yourself for next year if you like.",
    nameCopy: "Name this copy",
    noteLabel: "A note to yourself for next year (optional)",
    notePlaceholder: "What should you remember next year?",
    noteHelp: "Kept with this copy, and shown on your Home page until you put it away.",
    closeButton: "Close the year",
    keepTheCopy: "Keep the copy",
    couldNotKeep: "Could not keep a copy of this year",
    /** When what you own dipped below the minimum during the year. */
    restart: {
      question: "Did you drop below the minimum (nisab) during this year?",
      body: "The madhhabs differ here. In the Hanafi madhhab only the start and end of the year matter, so a dip in between changes nothing. In the Maliki, Shafi'i and Hanbali madhhabs the year starts again from the day you are back above the minimum.",
      hanafi: "You follow the Hanafi madhhab, so you would normally leave it as it is.",
      ask: "Ask someone you trust if unsure.",
      day: "The day you were back above the minimum",
      button: "Start the year again from this day",
      confirm: "Start your zakat year again from {date}? The year will count from that day.",
      couldNot: "Could not start the year again",
    },
    /** The last two copies side by side. */
    compare: {
      title: "Your last two copies",
      /** The older copy, then the newer. Point the arrow the way the language reads. */
      line: "{older} ({olderDate}) → {newer} ({newerDate})",
      counted: "What counted",
      zakat: "Zakat that year",
      given: "Zakat given",
      openOlder: "Open older",
      openNewer: "Open newer",
    },
  },

  /** A year kept: the copy made when the year was closed. */
  copy: {
    eyebrow: "A year you kept",
    keptOn: "Kept on {date}",
    print: "Print or save PDF",
    delete: "Delete",
    deleting: "Deleting…",
    deleteConfirm: "Delete this copy?",
    couldNotDelete: "Could not delete this copy",
    nextBody: "Once you have given your zakat and kept this copy, start counting the next zakat year.",
    /** {link} is setDay, a link. */
    first: "First {link}.",
    setDay: "set your zakat day",
    earlier: "This copy is from an earlier year. Your current zakat year began {date}.",
    runsUntil: "This zakat year runs until {date}. You can start the next one on that day.",
    rollButton: "Start next year’s count on {date}",
    rollConfirm: "Start counting next year from {date}, the zakat day of the year you just closed?",
    rollHelp: "Your next zakat year starts on this year’s zakat day, so the next one falls a lunar year later.",
    couldNotRoll: "Could not start next year’s count",
    yourNote: "Your note",
    figures: "The figures",
    countedAfterDebts: "What counted, after debts",
    zakat: "Zakat",
    noneBelow: "None: below the minimum",
    rate: "Rate ({rate})",
    solarYear: "solar year",
    lunarYear: "lunar year",
    /** {window} is the days counted (range), or the year. */
    given: "Zakat given ({window})",
    range: "{start} to {end}",
    fitrGiven: "Zakat al-Fitr given",
    owned: "What you owned then",
    nothing: "Nothing was added that year.",
    staysAsItWas: "This copy stays as it was. Changing what you own today does not change it.",
    backHome: "Back to Home",
  },

  give: {
    /** Give: what is left of this year's zakat, then every gift noted, under this heading. */
    title: "What you gave",
    /** The top of the page: what is left of this year’s zakat, as a figure, by where the year stands. */
    toGive: "To give this year",
    toGiveSoFar: "To give this year, so far",
    toGiveEstimate: "To give this year, an estimate",
    /** Under the bar: {given} and {due} are amounts, shown in the figures’ type. */
    givenOf: "Given {given} of {due}",
    /** Under the list: what was given of each kind, every year together. */
    totals: "In all years",
    /** At the end of a gift’s own page. */
    remove: "Remove this gift",
    /** One line at the top once something is done; {amount} is the gift. */
    done: { noted: "{amount} noted", saved: "Saved", removed: "Removed" },
    download: "Download this list",
    workOutFitr: "Work out Zakat al-Fitr",
    covered: "That covers all of this year’s zakat. May Allah accept it from you.",
    /** {amount} is shown darker. */
    stillLeft: "{amount} of this year’s zakat is still to give.",
    amount: "Amount ({currency})",
    what: "What it was",
    options: {
      zakat: "Zakat (the yearly 2.5%)",
      fitr: "Zakat al-Fitr (before Eid)",
      purification: "Interest given away",
    },
    date: "Date",
    /** {link} is workOutAmount, a link. */
    fitrNote: "Zakat al-Fitr is separate. It does not count toward this year’s zakat. {link}.",
    workOutAmount: "Work out the amount",
    more: "Add who it went to, or a note (optional)",
    who: "Who it went to",
    whoPlaceholder: "e.g. Local mosque",
    note: "Note",
    notePlaceholder: "e.g. Ramadan",
    group: "Which group it went to",
    notSaying: "Not saying",
    /** {link} is seeGroups, a link. */
    groupsHelp: "The eight groups the Quran names, for your own record. {link}.",
    seeGroups: "See the groups",
    /** The eight groups who may receive zakat (Quran 9:60). Keep the Arabic name where it helps. */
    groups: {
      faqir: "The poor (al-fuqara’)",
      miskin: "The needy (al-masakin)",
      amil: "Zakat workers (al-‘amilin)",
      muallaf: "Hearts to be brought close (al-mu’allafah qulubuhum)",
      riqab: "Freeing people (fi al-riqab)",
      gharim: "People in debt (al-gharimin)",
      fisabilillah: "In the way of Allah (fi sabil Allah)",
      ibn_sabil: "Stranded travellers (ibn al-sabil)",
    },
    save: "Save it",
    empty: "Nothing noted yet. What you note shows here, newest first.",
    /** Each kind of gift, in the list. */
    types: {
      zakat: "Zakat",
      sadaqah: "Sadaqah",
      purification: "Interest given away",
      fitr: "Zakat al-Fitr",
    },
    removeConfirm: "Remove this gift ({amount})?",
    couldNotSave: "Could not record this gift",
    couldNotRemove: "Could not remove this gift",
  },

  /** The zakat statement (/statement): one page to print or save as a PDF. */
  statement: {
    eyebrow: "Zakat statement",
    /** {start} and {end} are days. Point the arrow the way the language reads. */
    titleHawl: "Zakat year {start} → {end}",
    /** Without a zakat day: the calendar year, and the Islamic year now. */
    titleYear: "{year} · {hijri} AH",
    preparedFor: "Prepared for {name} · {date}",
    dayHasCome: "Your zakat day has come.",
    stillToGive: "{amount} is still to give, after what you have noted.",
    noteGiven: "Note zakat I gave",
    howCounted: "How it was counted",
    madhhab: "Madhhab",
    nisabBy: "Minimum (nisab) set by",
    nisab: { gold: "Gold", silver: "Silver" },
    yearBy: "Year counted by",
    /** {rate} is the rate, such as 2.5%. */
    lunar: "Lunar year ({rate})",
    solar: "Solar year ({rate})",
    prices: "Gold / silver (per gram)",
    zakatYear: "Zakat year",
    /** {start} and {end} are Islamic dates. */
    hawl: "{start} → {end}",
    hawlCome: "The zakat day has come",
    daysLeft: { one: "{count} day left", other: "{count} days left" } as Plural,
    notSet: "Not set",
    counts: "What counts for zakat",
    nothing: "Nothing added.",
    what: "What",
    value: "Value",
    counted: "Counted",
    debts: "Debts",
    amount: "Amount",
    takenOff: "Taken off",
    notTakenOff: "Not taken off",
    sum: "The sum",
    zakatDue: "Zakat due",
    zakatSoFar: "Zakat, so far",
    status: "Status",
    /** {window} is this zakat year, or this calendar year. */
    givenIn: "Zakat given · {window}",
    sadaqahIn: "Sadaqah · {window}",
    interestIn: "Interest given away · {window}",
    fitrIn: "Zakat al-Fitr · {window}",
    interestNote: "Interest given away is not taken off zakat.",
    byGroup: "Zakat by group",
    gave: "What you gave · {window}",
    gaveLabel: "What you gave this year",
    date: "Date",
    kind: "Kind",
    to: "To",
    /** {group} is one of the eight groups. */
    zakatTo: "Zakat · {group}",
    /** {link} is the link to how it works (zakat.methodLink). */
    disclaimer:
      "This statement is a personal estimate from figures you entered. It is not a fatwa. Scholars differ on long-term equities, pensions, jewellery, and debt. {link}. For anything consequential, consult a qualified person of knowledge.",
  },

  /** Closing the year, step by step (/tools/…), and forgiving a debt. */
  closeYear: {
    eyebrow: "When your zakat day comes",
    title: "Close the year",
    intro: "Three short steps. Check for anything you forgot, give your zakat, then close the year: Mizan keeps a copy and starts counting the next.",
    /** {n} is the step's number. */
    step: "Step {n}",
    /** {n} of {total}. */
    stepOf: "Step {n} of {total}",
    start: "Start step 1",
    backHome: "Back to Home",
    /** The three steps, in order. */
    steps: {
      forgotten: "Anything you forgot?",
      envelopes: "Give your zakat",
      freeze: "Close the year",
    },
    navLabel: "Close the year, step by step",
    allSteps: "All steps",
    /** {step} is the next step's name. */
    next: "Next: {step}",
    /** Above each step: Close the year · step 1 of 3. */
    stepEyebrow: "Close the year · step {n} of {total}",
    forgotten: {
      intro: "People often forget these. Tick each one once you have thought about it, and add anything you own on “{page}”.",
      /** {done} of {total}. */
      done: "{done} of {total} thought about",
      add: "Add it to what I own",
      /** The ten things people often forget. */
      prompts: {
        wedding_gold: { label: "Wedding or family gold at home", hint: "Even if you rarely wear it. Your madhhab decides how much of it counts." },
        kids_accounts: { label: "Children’s accounts in your name", hint: "If you control the money, many count it as yours." },
        security_deposits: { label: "Rent or utility deposits you expect back", hint: "Often overlooked cash that is still yours." },
        gift_cards: { label: "Store credit and gift cards", hint: "Money you can spend is still yours, even in another pocket." },
        crypto_dust: { label: "Small crypto or exchange leftovers", hint: "Small amounts in old wallets add up." },
        employer_shares: { label: "Shares from work", hint: "Check your work benefits, not only your bank." },
        loans_out: { label: "Money friends or family still owe you", hint: "Money you expect back usually counts; money you may never get can wait." },
        business_float: { label: "Shop cash or stock you keep apart from your own money", hint: "Goods for sale and cash in the till still count." },
        foreign_account: { label: "An account abroad or in another currency", hint: "Use a rate you trust, and note where it came from." },
        refunds_pending: { label: "Tax refunds or insurance payouts already approved", hint: "If the amount is certain and yours, add it to what you own." },
      },
    },
    envelopes: {
      /** {link} is seeWho, a link. */
      intro: "Give it to people in need, then note it here. Not sure who may receive it? {link}.",
      seeWho: "See who can",
      total: "Zakat to give ({currency})",
      gave: "I gave {amount}",
    },
    forgive: {
      eyebrow: "Release",
      title: "Forgive a debt",
      intro: "“If the one who owes is in hardship, give him time until it eases; and to let it go as charity is better for you, if only you knew” (Quran 2:280). Forgiven money is no longer yours to count, so it comes off what you are owed. There is nothing to write down: it is between you and Allah.",
      done: "Done. It is no longer counted in your zakat.",
      accept: "May Allah accept it from you and make it easy for them.",
      seeZakat: "See my zakat",
      nothing: "Nothing to change: no money owed to you is in what you own, so none is counted in your zakat.",
      who: "Who owed you",
      howMuch: "How much you let go ({currency})",
      button: "Take it off what I am owed",
    },
  },

  /** Settings: sign-in and security (password, recovery code, two-step sign-in, email, devices, deleting the account). */
  security: {
    signedInAs: "Signed in as {email}.",
    signedInGoogle: "Signed in as {email} with Google.",
    recovered: "Password reset. Your recovery code is used up — make a new one below.",
    twoFactorOff: "Two-step sign-in is off; set it up again with your new phone.",
    claimed:
      "Google confirmed this is your email. It had never been confirmed here, so the account’s old password, recovery code and calendar link no longer work, and every other device was signed out. Set a new password below if you want one.",
    password: {
      change: "Change password",
      set: "Set a password",
      setButton: "Set password",
      googleOnly: "You sign in with Google. A password is only needed to sign in without it.",
      current: "Current",
      new: "New",
      confirm: "Confirm new",
      mismatch: "The new passwords do not match.",
      changed: "Password changed. Other devices have been signed out.",
      setDone: "Password set. You can now also sign in with your email and this password.",
      couldNot: "Could not change your password",
    },
    devices: {
      title: "Other devices",
      body: "Lost a phone or signed in somewhere shared? End every session except this one.",
      button: "Sign out other devices",
      busy: "Signing out…",
      done: "Every other device is signed out.",
      couldNot: "Could not sign out other devices",
    },
    remove: {
      title: "Delete account",
      body: "Removes everything for good: what you own, what you gave, the years you kept, and your settings. Download a backup first if you may want it later.",
      open: "Delete my account…",
      warning: "This cannot be undone. Everything stored for this account is erased.",
      password: "Your password",
      /** The word typed to confirm. Keep DELETE as it is: it is typed in capitals in every language. */
      typeIt: "Type DELETE",
      mustType: "Type DELETE to confirm.",
      button: "Delete everything",
      busy: "Deleting…",
      keep: "Keep my account",
      couldNot: "Could not delete your account",
    },
    recovery: {
      title: "Recovery code",
      withEmail: "A recovery code gets you back in even without your email.",
      noEmail: "This server sends no email. A recovery code is how you get back in if you forget your password.",
      keep: "Keep it somewhere safe, like a password manager.",
      haveOne: "You have one; making a new one cancels it.",
      saveNow: "Save this now. It will not be shown again.",
      copy: "Copy",
      copied: "Copied",
      password: "Your password",
      make: "Make code",
      making: "Making…",
      makeFirst: "Make a recovery code",
      makeNew: "Make a new recovery code",
      couldNot: "Could not make a recovery code",
    },
    twoStep: {
      title: "Two-step sign-in",
      on: "On. Signing in asks for your password and a code from your authenticator app.",
      off: "After your password, ask for a six-digit code from an authenticator app on your phone (Google Authenticator, Authy, 1Password, Aegis, and others). Someone who learns your password still cannot get in.",
      setUp: "Set up two-step sign-in",
      scan: "1. Scan this with your authenticator app.",
      qr: "QR code for your authenticator app",
      /** {link} is openApp, a link. */
      onPhone: "On this phone? {link}. Or type this key:",
      openApp: "Open it in your app",
      code: "2. Enter the code it shows",
      password: "3. Your password",
      turnOn: "Turn on",
      turnedOn: "Two-step sign-in is on. Keep your recovery code: it is the way back in if you lose this phone.",
      turnOff: "Turn off",
      offPassword: "Password",
      offCode: "Code from your app",
      turnOffButton: "Turn off two-step sign-in",
      turnedOff: "Two-step sign-in is off.",
      couldNotStart: "Could not start",
      couldNotOn: "Could not turn it on",
      couldNotOff: "Could not turn it off",
    },
    email: {
      title: "Email",
      confirmed: "Your email is confirmed.",
      expired: "That confirmation link has expired or was already used. Send a new one below.",
      verified: "{email} is confirmed, so you can reset your password by email.",
      reminders: "Email me a week before my zakat day, and on the day.",
      remindersNote: "Reminders carry the date and a link, never amounts.",
      confirm: "Confirm {email} to reset your password by email if you forget it, and to get zakat day reminders if you want them.",
      sent: "Sent. Open the link in that email within 24 hours.",
      send: "Send a confirmation link",
      couldNotSend: "Could not send the link",
      couldNotSave: "Could not save that",
    },
  },

  /** What I own: bringing in many at once from a spreadsheet. */
  importSheet: {
    title: "Add many at once, from a spreadsheet",
    intro: "Paste rows from a spreadsheet, or choose a CSV file. Two columns are enough, a name and an amount; Mizan guesses what kind each one is.",
    choose: "Choose file",
    sample: "Load sample",
    pasteLabel: "Rows to bring in",
    preview: "Preview",
    bringIn: { one: "Add {count}", other: "Add {count}" } as Plural,
    busy: "Adding…",
    added: { one: "Added {count}.", other: "Added {count}." } as Plural,
    couldNot: "Could not add them",
    name: "Name",
    kind: "Kind",
    amount: "Amount",
    /** {label} is the row's name. */
    kindFor: "Kind for {label}",
    /** What could not be read, line by line. {line} is the line's number. */
    problems: {
      nothing: "There is nothing to bring in.",
      oneColumn: "Each line needs a name and an amount.",
      noName: "Line {line}: no name.",
      noAmount: "Line {line}: could not read an amount for “{label}”.",
      negative: "Line {line}: “{label}” is below zero. Add it under debts instead.",
    },
  },

  /** The zakat day in a calendar app: the file, the subscribed feed and Google Calendar. Never any amounts. */
  calendarFile: {
    summary: "Mizan — your zakat day",
    /** By the Islamic calendar chosen in Settings. */
    description: {
      lunar: "One lunar year is complete. Confirm with local moon-sighting before paying. Open Mizan → Zakat.",
      ummAlQura: "One Umm al-Qura year is complete. Confirm with local moon-sighting before paying. Open Mizan → Zakat.",
    },
    /** The reminder the day before, in a subscribed calendar. */
    tomorrow: "Your zakat day is tomorrow",
    /** The subscribed calendar's name. */
    feedName: "Mizan hawl",
  },

  /** The months of the Islamic year, as they are said in this language. */
  hijriMonths: [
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
};

export type AppMessages = typeof app;
export default app;
