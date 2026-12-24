import type { Messages } from "@/i18n/messages";

/**
 * Everything My zakat says, in one language: its own words (`my`), and the
 * few it shares with the guide's answer and the calculator, so the same thing
 * is said the same way on each.
 */
export type MyWords = Messages["my"] & {
  reminders: Messages["common"]["reminders"];
  /** After a link to a page that is in English only, in another language. */
  inEnglish: string;
  /** "Change my answers". */
  change: string;
  /** "Who can receive zakat?". */
  who: string;
  jewellery: { in: string; out: string; ifCounted: string; ifNone: string };
  noneDue: string;
  /** "{rate} of {net}", under the zakat. */
  of: string;
  /** The line of what counts against the nisab, as the answer and the calculator name it. */
  balance: { above: string; below: string; counts: string; nisabGold: string; nisabSilver: string };
  debts: string;
  /** Under the prayer for acceptance, once all is given. */
  dua: string;
  /** The calculator's name for each kind of wealth, by its key. */
  fields: Record<string, string>;
  /** The calculator's name for each registered account (RRSP, 401(k)…), by its key. */
  accounts: Record<string, string>;
  /** Said when money in another currency has no rate. */
  rateMissing: string;
};

/** My zakat's words from a language's messages. Plain data, for the server to hand to the page. */
export function myWords(all: Messages): MyWords {
  const r = all.guide.result;
  return {
    ...all.my,
    reminders: all.common.reminders,
    inEnglish: all.common.inEnglish,
    change: r.change,
    who: r.who,
    jewellery: { in: r.jewelleryIn, out: r.jewelleryOut, ifCounted: r.jewelleryIf, ifNone: r.jewelleryIfNone },
    noneDue: all.calc.noneDue,
    of: r.of,
    balance: {
      above: all.calc.balanceAbove,
      below: all.calc.balanceBelow,
      counts: all.calc.netWealth,
      nisabGold: all.calc.nisabGold,
      nisabSilver: all.calc.nisabSilver,
    },
    debts: all.calc.debtsDueNow,
    dua: all.calc.acceptDua,
    fields: Object.fromEntries(Object.entries(all.calc.fields).map(([key, f]) => [key, f.label])),
    accounts: Object.fromEntries(Object.entries(all.calc.accounts.kinds).map(([key, a]) => [key, a.label])),
    rateMissing: all.calc.foreign.failed,
  };
}
