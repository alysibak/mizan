/**
 * Every tool that remembers something on the phone, in one list. A tool adds
 * one entry here and the rest follows: My zakat shows it with where it stands
 * and puts what it owes on the to-do list, the home page offers it to someone
 * coming back, and it is saved in a copy and moved to a new phone with
 * everything else. Pure, so it is tested.
 */
import { counted, daysText, fmt, type Counted } from "@/i18n/config";
import { parseAmount, type DecimalMark } from "./calculator";
import { FARM_KEY, farmDues, parseFarm } from "./farm";
import { FASTS_KEY, fastsKept, fastsOwed, parseFasts } from "./fasts";
import { DEBTS_KEY, debtTotals, parseDebts, repaymentsDue } from "./debts";
import { FITR_KEY, parseFitr, zakatAlFitr } from "./fitr";
import { INTEREST_KEY, parseInterest } from "./interest";
import { MISSED_KEY, missedZakat, parseTally, tallyAmounts } from "./missed";
import { PLEDGES_KEY, parsePledges } from "./neighbours-phone";

export const FAMILY_KEY = "mizan-family-v1";

export interface PhoneContext {
  today: Date;
  /** Amounts in the visitor's currency. */
  money: (n: number) => string;
  /** How the visitor writes decimals, for the tallies typed in their own way. */
  decimal: DecimalMark;
  /** For numbers in words, such as kilograms. */
  intl: string;
}

/** One tool's line: what it is, where it stands, and where to carry on. */
export interface PhoneLine {
  key: string;
  /** A picture key from the page icons. */
  icon: string;
  title: string;
  status: string;
  href: string;
}

/**
 * The lines' words. These are the English ones; each language's are in its
 * messages (`my.lines`), and a test keeps the English there the same as here.
 */
export interface PhoneWords {
  missed: { title: string; left: string; done: string };
  farm: { title: string; give: string; crop: string; herd: string; herds: Record<"sheep" | "cattle" | "camels", string> };
  interest: { title: string; toGive: string; given: string };
  family: { title: string; people: Counted };
  fitr: { title: string; status: Counted };
  fasts: { title: string; left: Counted; toGive: string; kaffarah: string; done: string };
  debts: { title: string; owedToYou: string; youOwe: string; done: string };
  pledges: { title: string; status: Counted };
}

export const PHONE_WORDS: PhoneWords = {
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
    people: { one: "1 person, weighed on their own", other: "{count} people, each weighed on their own" },
  },
  fitr: {
    title: "Zakat al-Fitr",
    status: { one: "{amount} for 1 person, before the Eid prayer", other: "{amount} for {count} people, before the Eid prayer" },
  },
  fasts: {
    title: "Missed fasts",
    left: { one: "1 fast to make up", other: "{count} fasts to make up" },
    toGive: "{amount} to give",
    kaffarah: "{days} of kaffarah",
    done: "All made up",
  },
  debts: { title: "Money lent and borrowed", owedToYou: "{amount} owed to you", youOwe: "you owe {amount}", done: "All paid back" },
  pledges: { title: "Help a family near you", status: { one: "1 promise: see if it arrived", other: "{count} promises: see if they arrived" } },
};

/** What the phone's tools say is still owed, for the to-do list. */
export interface PhoneDues {
  missedLeft: number;
  interestToGive: number;
  farmDue: boolean;
  /** Missed fasts still to make up, and fidya or oath food still to give. */
  fastsLeft: number;
  fastsToGive: number;
  /** Repayments you owe that are late or due within a week. */
  repaymentsDue: number;
}

interface PhoneFeature {
  key: string;
  storageKey: string;
  /** Its line, or null when nothing worth showing is kept. */
  line: (raw: string | null, ctx: PhoneContext, w: PhoneWords) => PhoneLine | null;
  /** What it adds to the dues, if anything. */
  dues?: (raw: string | null, ctx: PhoneContext) => Partial<PhoneDues>;
}

function missedLeft(raw: string | null, ctx: PhoneContext) {
  const tally = parseTally(raw);
  const missed = missedZakat(tallyAmounts(tally, ctx.decimal), tally.months);
  return missed.valid ? Math.max(0, missed.total - parseAmount(tally.given, ctx.decimal)) : null;
}

/** What the farm page kept owes, read with the decimal mark it was typed with. */
function farmOwes(raw: string | null) {
  const farm = parseFarm(raw);
  return farmDues(farm, (v) => parseAmount(v, farm.decimal ?? "."));
}

export const PHONE_FEATURES: readonly PhoneFeature[] = [
  {
    key: "missed",
    storageKey: MISSED_KEY,
    line(raw, ctx, w) {
      const left = missedLeft(raw, ctx);
      if (left === null) return null;
      return {
        key: "missed",
        icon: "missed",
        title: w.missed.title,
        status: left > 0.005 ? fmt(w.missed.left, { amount: ctx.money(left) }) : w.missed.done,
        href: "/missed-years",
      };
    },
    dues: (raw, ctx) => ({ missedLeft: missedLeft(raw, ctx) ?? 0 }),
  },
  {
    key: "farm",
    storageKey: FARM_KEY,
    line(raw, ctx, w) {
      const owes = farmOwes(raw);
      if (!(owes.cropKg > 0) && !owes.herds.length) return null;
      const parts = [
        owes.cropKg > 0 ? fmt(w.farm.crop, { kg: owes.cropKg.toLocaleString(ctx.intl) }) : "",
        ...owes.herds.map((h) =>
          h.dues.map((d) => fmt(w.farm.herd, { count: d.count.toLocaleString(ctx.intl), herd: w.farm.herds[h.herd] })).join(", "),
        ),
      ].filter(Boolean);
      return { key: "farm", icon: "farm", title: w.farm.title, status: fmt(w.farm.give, { what: parts.join("; ") }), href: "/farm" };
    },
    dues(raw) {
      const owes = farmOwes(raw);
      return { farmDue: owes.cropKg > 0 || owes.herds.length > 0 };
    },
  },
  {
    key: "interest",
    storageKey: INTEREST_KEY,
    line(raw, ctx, w) {
      const interest = parseInterest(raw);
      const amount = parseAmount(interest.interest, ".");
      if (!(amount > 0)) return null;
      return {
        key: "interest",
        icon: "interest",
        title: w.interest.title,
        status: fmt(interest.given ? w.interest.given : w.interest.toGive, { amount: ctx.money(amount) }),
        href: "/interest",
      };
    },
    dues(raw) {
      const interest = parseInterest(raw);
      return { interestToGive: interest.given ? 0 : parseAmount(interest.interest, ".") || 0 };
    },
  },
  {
    key: "family",
    storageKey: FAMILY_KEY,
    line(raw, ctx, w) {
      let count = 0;
      try {
        const members = raw ? (JSON.parse(raw) as { members?: unknown[] }).members : null;
        count = Array.isArray(members) ? members.length : 0;
      } catch {
        /* nothing readable kept */
      }
      return count > 1
        ? { key: "family", icon: "family", title: w.family.title, status: counted(w.family.people, count, ctx.intl), href: "/family" }
        : null;
    },
  },
  {
    key: "fitr",
    storageKey: FITR_KEY,
    line(raw, ctx, w) {
      const fitr = parseFitr(raw);
      const people = parseInt(fitr.people, 10) || 0;
      const result = zakatAlFitr(people, parseFloat(fitr.perPerson) || 0);
      if (!(result.total > 0)) return null;
      return {
        key: "fitr",
        icon: "fitr",
        title: w.fitr.title,
        status: counted(w.fitr.status, people, ctx.intl).replace("{amount}", ctx.money(result.total)),
        href: "/zakat-al-fitr",
      };
    },
  },
  {
    key: "fasts",
    storageKey: FASTS_KEY,
    line(raw, ctx, w) {
      const s = parseFasts(raw);
      if (!fastsKept(s)) return null;
      const owed = fastsOwed(s, parseAmount(s.perDay, "."));
      const parts = [
        owed.left > 0 ? counted(w.fasts.left, owed.left, ctx.intl) : "",
        owed.toGive > 0.005 ? fmt(w.fasts.toGive, { amount: ctx.money(owed.toGive) }) : "",
        owed.kaffarahDays > 0 && !s.kaffarahDone ? fmt(w.fasts.kaffarah, { days: daysText(owed.kaffarahDays, ctx.intl) }) : "",
      ].filter(Boolean);
      return {
        key: "fasts",
        icon: "fasts",
        title: w.fasts.title,
        status: parts.length ? parts.join(" · ") : w.fasts.done,
        href: "/fasts",
      };
    },
    dues(raw) {
      const s = parseFasts(raw);
      const owed = fastsOwed(s, parseAmount(s.perDay, "."));
      return { fastsLeft: owed.left, fastsToGive: owed.toGive };
    },
  },
  {
    key: "debts",
    storageKey: DEBTS_KEY,
    line(raw, ctx, w) {
      const notes = parseDebts(raw);
      if (!notes.length) return null;
      const t = debtTotals(notes);
      const parts = [
        t.owedToYou > 0 ? fmt(w.debts.owedToYou, { amount: ctx.money(t.owedToYou) }) : "",
        t.youOwe > 0 ? fmt(w.debts.youOwe, { amount: ctx.money(t.youOwe) }) : "",
      ].filter(Boolean);
      // "You owe…" starts the line with a capital when nothing is owed to you.
      const joined = parts.join(" · ");
      return {
        key: "debts",
        icon: "debts",
        title: w.debts.title,
        status: joined ? joined.charAt(0).toLocaleUpperCase(ctx.intl) + joined.slice(1) : w.debts.done,
        href: "/debts",
      };
    },
    dues: (raw, ctx) => ({ repaymentsDue: repaymentsDue(parseDebts(raw), ctx.today) }),
  },
  {
    key: "pledges",
    storageKey: PLEDGES_KEY,
    line(raw, ctx, w) {
      const n = parsePledges(raw).length;
      if (!n) return null;
      return {
        key: "pledges",
        icon: "neighbours",
        title: w.pledges.title,
        status: counted(w.pledges.status, n, ctx.intl),
        href: "/neighbours/mine",
      };
    },
  },
];

/** The storage keys of every tool above. */
export const PHONE_KEYS: readonly string[] = PHONE_FEATURES.map((f) => f.storageKey);

/** Each tool's line, in the list's order, leaving out those with nothing kept. */
export function phoneLines(
  read: (key: string) => string | null,
  ctx: PhoneContext,
  words: PhoneWords = PHONE_WORDS,
): PhoneLine[] {
  return PHONE_FEATURES.map((f) => f.line(read(f.storageKey), ctx, words)).filter((l): l is PhoneLine => l !== null);
}

/** What the tools say is still owed. */
export function phoneDues(read: (key: string) => string | null, ctx: PhoneContext): PhoneDues {
  const dues: PhoneDues = {
    missedLeft: 0,
    interestToGive: 0,
    farmDue: false,
    fastsLeft: 0,
    fastsToGive: 0,
    repaymentsDue: 0,
  };
  for (const f of PHONE_FEATURES) Object.assign(dues, f.dues?.(read(f.storageKey), ctx));
  return dues;
}
