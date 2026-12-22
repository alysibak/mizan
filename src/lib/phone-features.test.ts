import { describe, expect, it } from "vitest";
import { BACKUP_KEYS } from "./my-zakat";
import { messagesFor } from "@/i18n/messages";
import { PHONE_KEYS, phoneDues, phoneLines, type PhoneContext } from "./phone-features";

const ctx: PhoneContext = {
  today: new Date(2026, 9, 20),
  money: (n) => `US$${n.toFixed(2)}`,
  decimal: ".",
  intl: "en-CA",
};
const reader = (store: Record<string, string>) => (key: string) => store[key] ?? null;

describe("the phone registry", () => {
  it("shows nothing for a phone that keeps nothing", () => {
    expect(phoneLines(reader({}), ctx)).toEqual([]);
    expect(phoneDues(reader({}), ctx)).toEqual({
      missedLeft: 0,
      interestToGive: 0,
      farmDue: false,
      fastsLeft: 0,
      fastsToGive: 0,
      repaymentsDue: 0,
    });
  });

  it("gives each tool that keeps something a line, in order, and what it owes", () => {
    const store = {
      "mizan-missed-v1": JSON.stringify({ years: "2", same: "10000", different: false, each: [], months: 1, given: "100" }),
      "mizan-interest-v1": JSON.stringify({ balance: "1000", interest: "20", given: false }),
      "mizan-family-v1": JSON.stringify({ members: [{}, {}, {}] }),
      "mizan-fitr-v1": JSON.stringify({ people: "4", perPerson: "10" }),
    };
    const lines = phoneLines(reader(store), ctx);
    expect(lines.map((l) => l.key)).toEqual(["missed", "interest", "family", "fitr"]);
    expect(lines[0]).toMatchObject({ title: "Past years", status: "US$400.00 still to give", href: "/missed-years" });
    expect(lines[1].status).toBe("US$20.00 to give away");
    expect(lines[2].status).toBe("3 people, each weighed on their own");
    expect(lines[3].status).toBe("US$40.00 for 4 people, before the Eid prayer");
    expect(phoneDues(reader(store), ctx)).toEqual({
      missedLeft: 400,
      interestToGive: 20,
      farmDue: false,
      fastsLeft: 0,
      fastsToGive: 0,
      repaymentsDue: 0,
    });
  });

  it("counts money lent and borrowed, and repayments coming up", () => {
    const store = {
      "mizan-debts-v1": JSON.stringify({
        notes: [
          { id: "a", kind: "lent", who: "Ali", amount: "500", paid: "100", due: "", made: "2026-10-01", status: "open" },
          { id: "b", kind: "borrowed", who: "Sara", amount: "80", paid: "", due: "2026-10-24", made: "2026-10-01", status: "open" },
        ],
      }),
    };
    expect(phoneLines(reader(store), ctx)[0]).toMatchObject({
      key: "debts",
      status: "US$400.00 owed to you · you owe US$80.00",
      href: "/debts",
    });
    expect(phoneDues(reader(store), ctx).repaymentsDue).toBe(1);

    // Only borrowed: the line starts with a capital.
    const borrowed = {
      "mizan-debts-v1": JSON.stringify({
        notes: [{ id: "b", kind: "borrowed", who: "Sara", amount: "80", paid: "", due: "", made: "2026-10-01", status: "open" }],
      }),
    };
    expect(phoneLines(reader(borrowed), ctx)[0].status).toBe("You owe US$80.00");
  });

  it("reads the farm's figures with the decimal mark they were typed with", () => {
    // "1.200" typed on the Turkish page is twelve hundred kilograms: a tenth is 120.
    const farm = { harvest: "1.200", unit: "kg", watering: "rain", counts: { sheep: "", cattle: "", camels: "" }, grazing: true };
    const turkish = { "mizan-farm-v1": JSON.stringify({ ...farm, decimal: "," }) };
    expect(phoneLines(reader(turkish), ctx)[0]).toMatchObject({ key: "farm", status: "Give 120 kg of your harvest" });
    expect(phoneDues(reader(turkish), ctx).farmDue).toBe(true);
    // Kept before the page was in other languages, it was typed with ".": 1.2 kg is below the nisab.
    expect(phoneDues(reader({ "mizan-farm-v1": JSON.stringify(farm) }), ctx).farmDue).toBe(false);
  });

  it("reads interest, fidya and missed years with the mark they were typed with", () => {
    // "500.000" typed on the Indonesian page is half a million, wherever it is read.
    const indonesian = {
      "mizan-interest-v1": JSON.stringify({ balance: "20.000.000", interest: "500.000", given: false, decimal: "," }),
      "mizan-fasts-v1": JSON.stringify({ fidyaDays: "3", perDay: "25.000", decimal: "," }),
      "mizan-missed-v1": JSON.stringify({ years: "1", same: "40.000.000", given: "250.000", decimal: "," }),
    };
    expect(phoneDues(reader(indonesian), ctx)).toMatchObject({
      interestToGive: 500_000,
      fastsToGive: 75_000,
      missedLeft: 750_000,
    });
    // Kept before its mark was, a figure was typed with ".".
    const early = { "mizan-interest-v1": JSON.stringify({ balance: "1000", interest: "20.125", given: false }) };
    expect(phoneDues(reader(early), ctx).interestToGive).toBe(20.125);
  });

  it("says the lines in the page's language", () => {
    const fr = messagesFor("fr").my.lines;
    const store = { "mizan-fasts-v1": JSON.stringify({ owed: "10", madeUp: 3, fidyaDays: "", perDay: "", kaffarah: "" }) };
    expect(phoneLines(reader(store), { ...ctx, intl: "fr-FR" }, fr)[0]).toMatchObject({
      title: "Jeûnes manqués",
      status: "7 jeûnes à rattraper",
    });
  });

  it("counts interest already given away as nothing owed", () => {
    const store = { "mizan-interest-v1": JSON.stringify({ balance: "1000", interest: "20", given: true }) };
    expect(phoneLines(reader(store), ctx)[0].status).toBe("US$20.00 given away");
    expect(phoneDues(reader(store), ctx).interestToGive).toBe(0);
  });

  it("counts missed fasts still to make up, and fidya still to give", () => {
    const store = {
      "mizan-fasts-v1": JSON.stringify({ owed: "10", madeUp: 3, fidyaDays: "5", perDay: "8", kaffarah: "1" }),
    };
    expect(phoneLines(reader(store), ctx)[0]).toMatchObject({
      key: "fasts",
      status: "7 fasts to make up · US$40.00 to give · 60 days of kaffarah",
      href: "/fasts",
    });
    expect(phoneDues(reader(store), ctx)).toMatchObject({ fastsLeft: 7, fastsToGive: 40 });
  });

  it("is saved and moved with everything else", () => {
    for (const key of PHONE_KEYS) expect(BACKUP_KEYS).toContain(key);
  });
});
