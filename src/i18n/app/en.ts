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
    orEmail: "or with your email",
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

  begin: {
    metaTitle: "Set up your account",
    title: "{name}, let’s set up your account",
    later: "You can change it later.",
    steps: ["Your zakat day", "What you have"],
    stepsLabel: "Steps",
    amountsIn: "Amounts in {currency}",
    currencyLabel: "The money you count in",
    gettingPrices: "Getting today’s gold and silver prices…",
    todaysPrices: "Today’s prices: gold {gold}, silver {silver} a gram",
    pricesFailed: "We could not get today’s prices. Enter the price of a gram, as your jeweller says.",
    goldGram: "Gold, a gram ({currency})",
    silverGram: "Silver, a gram ({currency})",
    needPrices: "Enter today’s gold and silver prices for a gram, so Mizan knows the minimum (nisab).",
    yearTitle: "When did your zakat year start?",
    fromMy: "From My zakat: your zakat day, {date}.",
    mostPeople: "Most people use 1 Ramadan.",
    dayStarted: "The day it started",
    dueAround: "Zakat is due a year later, around {date}.",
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
    kinds: {
      bank: "Money in the bank",
      cash: "Cash in hand",
      gold: "Gold coins and bars",
      silver: "Silver coins and bars",
      receivables: "Money owed to you",
      other: "Something else",
    },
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
  },

  /** Home: the account's first page. */
  home: {
    checklist: {
      zakatDay: "Set your zakat day",
      addOwn: "Add what you own",
      pricesAgain: "Check gold and silver prices again",
      pricesToday: "Check today’s gold and silver prices",
      codeOrEmail: "Confirm your email, or save a code in case you forget your password",
      code: "Save a code in case you forget your password",
    },
    belowTitle: "No zakat to pay right now.",
    belowBody: "What counts for zakat, {net}, is below the minimum (nisab) of {nisab}.",
    aboutTitle: "Your zakat would be about {amount}.",
    dueOn: "Due on your zakat day, {date}.",
    dueAfterYear: "Due one lunar year after you first had the minimum (nisab). Set that day, and Mizan will tell you when.",
    givenSoFar: "You have given {amount} so far.",
    nothingYet: "Nothing added yet",
    giveNow: "Zakat to give now: {amount}",
    allGiven: "You have given all of this year’s zakat.",
    yourZakat: "Your zakat",
    addIntro: "Add your savings, cash and gold, and Mizan works out your zakat.",
    addOwn: "Add what I own",
    setDay: "Set my zakat day",
    dayHasCome: "Your zakat day has come, and you have more than the minimum (nisab).",
    closeIntro: "Close the year: Mizan keeps a copy and starts counting the next one.",
    desk: "Mosque desk: {name}",
    deskWhat: "Needs, payments to confirm, and reports",
    dayTitle: "Your zakat day",
    seeYear: "See this year",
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
      ask: "Ask a question",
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
    counts: "What counts",
    /** {standard} is the word for silver or gold below. */
    minimum: "Minimum (nisab, {standard})",
    silver: "silver",
    gold: "gold",
    above: "Above the minimum: zakat is due on your zakat day.",
    below: "Below the minimum: no zakat is due.",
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
