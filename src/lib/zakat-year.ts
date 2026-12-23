/**
 * Which zakat year giving on the phone belongs to. The figures, what has been
 * given and the record of past years are kept apart; this reads them
 * together, so that zakat given before the zakat day counts when the day
 * comes, a year that is closed asks for nothing more, and what was given for
 * a year left open is not taken for the next one's. Pure, so it is tested.
 */
import { figuresMark, parseAmount, type CalcDraft } from "./calculator";
import { gregorianToHijri } from "./hijri";
import {
  addPayment,
  closeYear,
  comingZakatDay,
  daysUntil,
  draftAmount,
  hijriYearOf,
  lastZakatDay,
  paymentsTotal,
  removePayment,
  type MyZakat,
  type Payment,
  type YearRecord,
  type ZakatDay,
} from "./my-zakat";

/** Giving begun this long after a zakat day is still for that day; later, it is for the next. */
const AFTER = 60;
/** This long before the next zakat day, it is that year's zakat that is worked out and given. */
const BEFORE = 60;
/** Days in an Islamic year. With no zakat day chosen, a year runs from its first gift. */
const YEAR = 354;

/** What is given and not yet in the record, as it is kept beside the figures. */
export type Giving = Pick<CalcDraft, "given" | "noted">;

/** The two places a zakat year is kept, which always change together. */
export interface Kept {
  my: MyZakat;
  giving: Giving;
}

export interface ZakatYear {
  /** The zakat day that giving counts for now; null until one is chosen. */
  day: Date | null;
  /** The Islamic year of that day, which names the year in the record. */
  hijriYear: number;
  /** Days since that day came: 0 on it, null while it is ahead or none is chosen. */
  since: number | null;
  given: number;
  /** By the figures now; or as it was when all of it was given, for prices moving after that change nothing. */
  due: number;
  /** Its record, once closed: nothing more is due until the next one. */
  closed: YearRecord | null;
  /** Closed, and the figures are not the ones it was closed on. */
  changed: boolean;
  /** The year that closing now puts in the record; null while its day is still to come. */
  closes: number | null;
}

export interface YearNow extends Kept {
  year: ZakatYear;
  /** What is due by the figures as they are now. */
  live: number;
  /** YYYY-MM-DD the giving began; null with none, or where that is not known. */
  since: string | null;
  /**
   * Not as it was read: a past year has gone into the record, or one closed
   * before its day is open again. It is kept with the next change.
   */
  tidied: boolean;
}

function localDay(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}
const isoOf = (utcDay: Date) => utcDay.toISOString().slice(0, 10);
const isoLocal = (d: Date) => isoOf(new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())));
const yearOf = (utcDay: Date) => gregorianToHijri(utcDay, "umalqura").year;
const daysSince = (utcDay: Date, today: Date) => 0 - daysUntil(utcDay, today);
const sinceIso = (iso: string, today: Date) => daysSince(new Date(`${iso}T00:00:00Z`), today);
/** All of it, to the cent. */
const covers = (given: number, due: number) => given >= due - 0.005;

const recordOf = (my: MyZakat, day: Date) => my.history.find((h) => h.hijriYear === yearOf(day)) ?? null;
/** Closed on its zakat day or after it. */
const closedOn = (my: MyZakat, day: Date) => (recordOf(my, day)?.closed ?? "") >= isoOf(day);

/** How much is given toward a year still open, and the day the first of it was. */
function opened({ my, giving }: Kept, draft: CalcDraft): { given: number; since: string | null } {
  const given = parseAmount(giving.given, draft.decimal);
  if (!(given > 0)) return { given: 0, since: null };
  const days = my.payments.map((p) => p.day);
  // The rest was typed as a total. Typed before its day was kept, it was
  // about when the figures last had their prices.
  const typed = giving.noted?.since ?? draft.pricesAsOf?.slice(0, 10);
  if (given - paymentsTotal(my.payments) > 0.005 && typed) days.push(typed);
  return { given, since: days.sort()[0] ?? null };
}

/** The zakat day that giving begun on this day is for. A year that is closed takes no more. */
function dayFor(my: MyZakat, zd: ZakatDay, began: Date): Date {
  const last = lastZakatDay(zd, began);
  let day = daysSince(last, began) <= AFTER ? last : comingZakatDay(zd, began);
  while (closedOn(my, day)) day = comingZakatDay(zd, localDay(isoOf(day)));
  return day;
}

/** With no zakat day, years are named by when they are closed; two closed in one get their own. */
function nameOfYear(my: MyZakat, date: Date): number {
  const last = my.history[my.history.length - 1];
  return Math.max(hijriYearOf(date), (last?.hijriYear ?? 0) + 1);
}

/**
 * A year closed before its zakat day came, open again: what was given counts
 * for that day, when the figures are looked at once more.
 */
function reopenedForItsDay(kept: Kept, draft: CalcDraft, today: Date): Kept {
  const { my } = kept;
  if (!my.zakatDay) return kept;
  const last = lastZakatDay(my.zakatDay, today);
  const next = comingZakatDay(my.zakatDay, today);
  const early = my.history.find(
    (h) =>
      h.currency === draft.currency &&
      (h.hijriYear === yearOf(next) ||
        (h.hijriYear === yearOf(last) && h.closed < isoOf(last) && daysSince(last, today) <= AFTER)),
  );
  if (!early) return kept;
  const { given, since } = opened(kept, draft);
  return {
    my: { ...my, history: my.history.filter((h) => h !== early) },
    giving: {
      given: draftAmount(given + early.given, draft.decimal),
      noted: {
        since: since && since < early.closed ? since : early.closed,
        last: early.closed,
        due: early.due,
        figures: early.figures ?? null,
      },
    },
  };
}

/**
 * Giving for a year that has passed, put in its record: the next zakat day
 * has come or is near, or its own is two months gone and all was given.
 */
function passedIntoRecord(kept: Kept, draft: CalcDraft, live: number, today: Date): Kept {
  const { my, giving } = kept;
  const { given, since } = opened(kept, draft);
  if (!since) return kept;
  const { noted } = giving;
  let hijriYear: number;
  if (my.zakatDay) {
    const day = dayFor(my, my.zakatDay, localDay(since));
    const ago = daysSince(day, today);
    if (ago < 0) return kept;
    const newer =
      day < lastZakatDay(my.zakatDay, today) || daysUntil(comingZakatDay(my.zakatDay, today), today) <= BEFORE;
    const all = (noted && noted.last >= isoOf(day) && covers(given, noted.due)) || (live > 0 && covers(given, live));
    if (!newer && !(ago > AFTER && all)) return kept;
    hijriYear = yearOf(day);
  } else {
    if (sinceIso(since, today) <= YEAR - BEFORE) return kept;
    hijriYear = nameOfYear(my, localDay(since));
  }
  return {
    my: closeYear(
      my,
      {
        hijriYear,
        currency: draft.currency,
        due: noted?.due || live || given,
        given,
        figures: noted?.figures ?? figuresMark(draft),
      },
      // With no zakat day the next year is counted from this one's first gift, not from today.
      my.zakatDay ? today : localDay(since),
    ),
    giving: { given: "", noted: undefined },
  };
}

/** Whether the figures are other than a year was closed on. */
function changedSince(record: YearRecord, draft: CalcDraft, live: number): boolean {
  if (record.currency !== draft.currency) return true;
  // Closed before the figures were noted with it: by the amount instead.
  return record.figures === undefined ? Math.abs(live - record.due) >= 0.5 : record.figures !== figuresMark(draft);
}

type Where = Pick<ZakatYear, "day" | "hijriYear" | "since" | "closed" | "closes">;

/** The zakat day the giving counts for now, and whether its year is closed. */
function whereInYear(kept: Kept, draft: CalcDraft, live: number, today: Date): Where {
  const { my } = kept;
  const { given, since } = opened(kept, draft);
  // Figures changed two months or more after a year is closed are for the next one.
  const over = (record: YearRecord | null, ago: number) =>
    record !== null && !given && !(ago > AFTER && changedSince(record, draft, live));
  if (!my.zakatDay) {
    const last = my.history[my.history.length - 1] ?? null;
    const ago = last ? sinceIso(last.closed, today) : 0;
    const closed = ago <= YEAR - BEFORE && over(last, ago) ? last : null;
    const hijriYear = closed ? closed.hijriYear : nameOfYear(my, today);
    return { day: null, hijriYear, since: null, closed, closes: closed ? null : hijriYear };
  }
  const last = lastZakatDay(my.zakatDay, today);
  const next = comingZakatDay(my.zakatDay, today);
  const sinceLast = daysSince(last, today);
  const untilNext = daysUntil(next, today);

  let day: Date;
  if (since) day = dayFor(my, my.zakatDay, localDay(since));
  else if (untilNext <= BEFORE) day = next;
  else if (sinceLast <= AFTER) day = given && closedOn(my, last) ? next : last;
  else day = over(recordOf(my, last), sinceLast) && !recordOf(my, next) ? last : next;

  const came = day <= last;
  const closed = !given && came ? recordOf(my, day) : null;
  // All given at once, months after a zakat day that was never closed, is
  // more often late for that one than early for the next: it can be closed.
  const late =
    sinceLast < untilNext &&
    !recordOf(my, last) &&
    !recordOf(my, next) &&
    (since === null || sinceIso(since, today) <= AFTER);
  return {
    day,
    hijriYear: yearOf(day),
    since: came ? sinceLast : null,
    closed,
    closes: closed ? null : came ? yearOf(day) : late ? yearOf(last) : null,
  };
}

/** Where someone is in their zakat year today. `live` is what is due by the figures now. */
export function yearNow(read: MyZakat, draft: CalcDraft, live: number, today: Date): YearNow {
  const asRead: Kept = { my: read, giving: { given: draft.given, noted: draft.noted } };
  const kept = passedIntoRecord(reopenedForItsDay(asRead, draft, today), draft, live, today);
  const { given, since } = opened(kept, draft);
  const where = whereInYear(kept, draft, live, today);
  const { closed, day } = where;
  const changed = closed !== null && changedSince(closed, draft, live);

  let due = live;
  const { noted } = kept.giving;
  if (closed && !changed) due = closed.due;
  else if (
    // All of it given, on or after the day, by the same figures: a price that moved since asks for no more.
    noted &&
    where.closes !== null &&
    (where.since === null || !day || noted.last >= isoOf(day)) &&
    noted.figures === figuresMark(draft) &&
    covers(given, noted.due)
  )
    due = noted.due;

  return {
    ...kept,
    year: { ...where, given: closed ? closed.given : given, due, changed },
    live,
    since,
    tidied: kept.my !== read,
  };
}

/** The total given, typed or added up: when it began stays, and what is due now is noted with it. */
function total(now: YearNow, draft: CalcDraft, given: string, today: Date): Giving {
  if (!(parseAmount(given, draft.decimal) > 0)) return { given, noted: undefined };
  const last = isoLocal(today);
  return { given, noted: { since: now.since ?? last, last, due: now.live, figures: figuresMark(draft) } };
}

/** "Given so far", typed as one total. */
export function typeTotal(now: YearNow, draft: CalcDraft, typed: string, today: Date): Kept {
  return { my: now.my, giving: total(now, draft, typed, today) };
}

/** A payment noted: in the list, and in the total beside the figures. */
export function notePayment(now: YearNow, draft: CalcDraft, payment: Omit<Payment, "id">, today: Date): Kept {
  const given = parseAmount(now.giving.given, draft.decimal) + payment.amount;
  return {
    my: addPayment(now.my, payment, today.getTime()),
    giving: total(now, draft, draftAmount(given, draft.decimal), today),
  };
}

/** A payment taken off the list, and off the total. */
export function dropPayment(now: YearNow, draft: CalcDraft, id: string, today: Date): Kept {
  const amount = now.my.payments.find((p) => p.id === id)?.amount ?? 0;
  const given = Math.max(0, parseAmount(now.giving.given, draft.decimal) - amount);
  return {
    my: removePayment(now.my, id),
    giving: total(now, draft, given > 0.005 ? draftAmount(given, draft.decimal) : "", today),
  };
}

/** This year put in the record. */
export function closeThisYear(now: YearNow, draft: CalcDraft, today: Date): Kept {
  const { closes, due, given } = now.year;
  if (closes === null) return now;
  return {
    my: closeYear(now.my, { hijriYear: closes, currency: draft.currency, due, given, figures: figuresMark(draft) }, today),
    giving: { given: "", noted: undefined },
  };
}

/**
 * The closed year open again, for something left out of it. Null where it is
 * not closed, or two months after its day: anything new is then the next
 * year's.
 */
export function reopenYear(now: YearNow, draft: CalcDraft, today: Date): Kept | null {
  const { day, since, closed } = now.year;
  if (!closed || closed.currency !== draft.currency || (since !== null && since > AFTER)) return null;
  return {
    my: { ...now.my, history: now.my.history.filter((h) => h !== closed) },
    giving: {
      given: draftAmount(closed.given, draft.decimal),
      noted: {
        since: day ? isoOf(day) : closed.closed,
        last: isoLocal(today),
        due: closed.due,
        figures: closed.figures ?? null,
      },
    },
  };
}

/** What is still owed on a year in the record. */
export function recordLeft(h: YearRecord): number {
  return covers(h.given, h.due) ? 0 : h.due - h.given;
}

/** The rest of a past year, given. */
export function settleYear(my: MyZakat, hijriYear: number): MyZakat {
  return {
    ...my,
    history: my.history.map((h) => (h.hijriYear === hijriYear ? { ...h, given: Math.max(h.given, h.due) } : h)),
  };
}
