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
