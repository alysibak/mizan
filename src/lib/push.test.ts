import { createECDH, randomBytes } from "crypto";
import { describe, expect, it } from "vitest";
import { hijriToGregorian } from "./hijri";
import {
  PUSH_GRACE_DAYS,
  isPushEndpoint,
  localHour,
  pushMessage,
  pushesDue,
  readPushStop,
  readPushSubscribe,
  sentAtStart,
  type PushRow,
} from "./push";

const FCM = "https://fcm.googleapis.com/fcm/send/abc:def";

function browserKeys() {
  const ecdh = createECDH("prime256v1");
  ecdh.generateKeys();
  return { p256dh: ecdh.getPublicKey().toString("base64url"), auth: randomBytes(16).toString("base64url") };
}

/** A UTC moment on a Gregorian day, at an hour. */
const at = (day: Date, hourUtc: number) => new Date(day.getTime() + hourUtc * 3_600_000);
const addDays = (day: Date, n: number) => new Date(day.getTime() + n * 86_400_000);
const iso = (day: Date) => day.toISOString().slice(0, 10);

// 1 Ramadan 1448 and 10 Muharram 1448, Umm al-Qura, as UTC midnights.
const RAMADAN_1448 = hijriToGregorian({ year: 1448, month: 9, day: 1 }, "umalqura");
const ASHURA_1448 = hijriToGregorian({ year: 1448, month: 1, day: 10 }, "umalqura");

function row(over: Partial<PushRow> = {}): PushRow {
  return {
    id: "r1",
    locale: "en",
    timezone: "Asia/Karachi", // UTC+5 all year
    ramadan: false,
    zakatMonth: null,
    zakatDay: null,
    ramadanSentFor: null,
    zakatSentFor: null,
    ...over,
  };
}

describe("isPushEndpoint", () => {
  it("takes the push services browsers use", () => {
    expect(isPushEndpoint(FCM)).toBe(true);
    expect(isPushEndpoint("https://updates.push.services.mozilla.com/wpush/v2/gAAAA")).toBe(true);
    expect(isPushEndpoint("https://web.push.apple.com/QGx1")).toBe(true);
    expect(isPushEndpoint("https://wns2-par02p.notify.windows.com/w/?token=x")).toBe(true);
  });

  it("refuses anything else", () => {
    expect(isPushEndpoint("http://fcm.googleapis.com/fcm/send/x")).toBe(false);
    expect(isPushEndpoint("https://fcm.googleapis.com.example.com/x")).toBe(false);
    expect(isPushEndpoint("https://evilpush.apple.com/x")).toBe(false);
    expect(isPushEndpoint("https://fcm.googleapis.com:8443/x")).toBe(false);
    expect(isPushEndpoint("https://user:pw@fcm.googleapis.com/x")).toBe(false);
    expect(isPushEndpoint("https://localhost/x")).toBe(false);
    expect(isPushEndpoint("https://169.254.169.254/latest")).toBe(false);
    expect(isPushEndpoint("not a link")).toBe(false);
    expect(isPushEndpoint(42)).toBe(false);
    expect(isPushEndpoint(FCM + "x".repeat(1100))).toBe(false);
  });
});

describe("readPushSubscribe", () => {
  const keys = browserKeys();
  const good = {
    subscription: { endpoint: FCM, expirationTime: null, keys },
    locale: "ur",
    timezone: "Asia/Karachi",
    ramadan: true,
    zakatDay: { month: 9, day: 1 },
  };

  it("reads what a phone sends", () => {
    expect(readPushSubscribe(good)).toEqual({
      endpoint: FCM,
      p256dh: keys.p256dh,
      auth: keys.auth,
      locale: "ur",
      timezone: "Asia/Karachi",
      ramadan: true,
      zakatDay: { month: 9, day: 1 },
    });
  });

  it("keeps keys in one spelling, padded or not", () => {
    const padded = { ...keys, auth: keys.auth + "==" };
    expect(readPushSubscribe({ ...good, subscription: { endpoint: FCM, keys: padded } })?.auth).toBe(keys.auth);
  });

  it("needs a real key and secret", () => {
    const short = { ...keys, p256dh: keys.p256dh.slice(0, 40) };
    expect(readPushSubscribe({ ...good, subscription: { endpoint: FCM, keys: short } })).toBeNull();
    const longAuth = { ...keys, auth: randomBytes(32).toString("base64url") };
    expect(readPushSubscribe({ ...good, subscription: { endpoint: FCM, keys: longAuth } })).toBeNull();
    const compressed = Buffer.from(keys.p256dh, "base64url");
    compressed[0] = 2;
    const notPoint = { ...keys, p256dh: compressed.toString("base64url") };
    expect(readPushSubscribe({ ...good, subscription: { endpoint: FCM, keys: notPoint } })).toBeNull();
    expect(readPushSubscribe({ ...good, subscription: { endpoint: "https://example.com/x", keys } })).toBeNull();
  });

  it("needs a known language and at least one reminder", () => {
    expect(readPushSubscribe({ ...good, locale: "de" })).toBeNull();
    expect(readPushSubscribe({ ...good, ramadan: false, zakatDay: null })).toBeNull();
    expect(readPushSubscribe({ ...good, ramadan: false })?.zakatDay).toEqual({ month: 9, day: 1 });
    expect(readPushSubscribe({ ...good, zakatDay: null })?.ramadan).toBe(true);
  });

  it("refuses a day the Islamic year does not always have", () => {
    expect(readPushSubscribe({ ...good, zakatDay: { month: 9, day: 30 } })).toBeNull();
    expect(readPushSubscribe({ ...good, zakatDay: { month: 13, day: 1 } })).toBeNull();
    expect(readPushSubscribe({ ...good, zakatDay: { month: 9.5, day: 1 } })).toBeNull();
    expect(readPushSubscribe({ ...good, zakatDay: "9-1" })).toBeNull();
  });

  it("drops a time zone it does not know, and keeps the rest", () => {
    expect(readPushSubscribe({ ...good, timezone: "Mars/Olympus" })?.timezone).toBeNull();
  });

  it("reads a stop", () => {
    expect(readPushStop({ endpoint: FCM })).toBe(FCM);
    expect(readPushStop({ endpoint: "https://example.com" })).toBeNull();
    expect(readPushStop(null)).toBeNull();
  });
});

describe("localHour", () => {
  it("reads the phone's clock", () => {
    const noonUtc = new Date("2027-01-10T12:00:00Z");
    expect(localHour("Asia/Karachi", noonUtc)).toBe(17);
    expect(localHour("America/Toronto", noonUtc)).toBe(7);
    expect(localHour(null, noonUtc)).toBe(12);
    expect(localHour("Mars/Olympus", noonUtc)).toBe(12);
  });
});

describe("pushesDue", () => {
  const zakat = row({ zakatMonth: 1, zakatDay: 10 });

  it("reminds on the zakat day, in the phone's daytime", () => {
    // 05:00 UTC is 10:00 in Karachi.
    expect(pushesDue([zakat], at(ASHURA_1448, 5))).toEqual([
      { id: "r1", kind: "zakat", locale: "en", sentFor: iso(ASHURA_1448) },
    ]);
  });

  it("waits through the phone's night", () => {
    // 18:00 UTC is 23:00 in Karachi; 01:00 UTC is 06:00.
    expect(pushesDue([zakat], at(ASHURA_1448, 18))).toEqual([]);
    expect(pushesDue([zakat], at(ASHURA_1448, 1))).toEqual([]);
  });

  it("still reminds a run or two late, and not after", () => {
    expect(pushesDue([zakat], at(addDays(ASHURA_1448, PUSH_GRACE_DAYS), 5))).toHaveLength(1);
    expect(pushesDue([zakat], at(addDays(ASHURA_1448, PUSH_GRACE_DAYS + 1), 5))).toEqual([]);
    expect(pushesDue([zakat], at(addDays(ASHURA_1448, -1), 5))).toEqual([]);
  });

  it("reminds once a year", () => {
    expect(pushesDue([{ ...zakat, zakatSentFor: iso(ASHURA_1448) }], at(ASHURA_1448, 5))).toEqual([]);
    // Last year's is no reason to skip this year's.
    expect(pushesDue([{ ...zakat, zakatSentFor: "2025-07-05" }], at(ASHURA_1448, 5))).toHaveLength(1);
  });

  it("reminds about four to seven days before Ramadan", () => {
    const ramadan = row({ ramadan: true });
    expect(pushesDue([ramadan], at(addDays(RAMADAN_1448, -7), 5))).toEqual([
      { id: "r1", kind: "ramadan", locale: "en", sentFor: 1448 },
    ]);
    expect(pushesDue([ramadan], at(addDays(RAMADAN_1448, -4), 5))).toHaveLength(1);
    expect(pushesDue([ramadan], at(addDays(RAMADAN_1448, -8), 5))).toEqual([]);
    expect(pushesDue([ramadan], at(addDays(RAMADAN_1448, -3), 5))).toEqual([]);
    expect(pushesDue([ramadan], at(addDays(RAMADAN_1448, 2), 5))).toEqual([]);
    expect(pushesDue([{ ...ramadan, ramadanSentFor: 1448 }], at(addDays(RAMADAN_1448, -6), 5))).toEqual([]);
  });

  it("sends one reminder a run, the zakat day first", () => {
    const both = row({ ramadan: true, zakatMonth: 8, zakatDay: 25 });
    const day = hijriToGregorian({ year: 1448, month: 8, day: 25 }, "umalqura");
    const now = at(day, 5);
    expect(pushesDue([both], now).map((d) => d.kind)).toEqual(["zakat"]);
    expect(pushesDue([{ ...both, zakatSentFor: iso(day) }], now).map((d) => d.kind)).toEqual(["ramadan"]);
  });

  it("falls back to English and UTC for a row it cannot read", () => {
    const odd = row({ locale: "xx", timezone: null, zakatMonth: 1, zakatDay: 10 });
    expect(pushesDue([odd], at(ASHURA_1448, 12))).toEqual([
      { id: "r1", kind: "zakat", locale: "en", sentFor: iso(ASHURA_1448) },
    ]);
  });
});

describe("sentAtStart", () => {
  it("counts a zakat day that is today or just gone as sent", () => {
    const zakatDay = { month: 1, day: 10 };
    expect(sentAtStart({ timezone: "Asia/Karachi", zakatDay }, at(ASHURA_1448, 5)).zakatSentFor).toBe(iso(ASHURA_1448));
    expect(sentAtStart({ timezone: "Asia/Karachi", zakatDay }, at(addDays(ASHURA_1448, 1), 5)).zakatSentFor).toBe(
      iso(ASHURA_1448),
    );
    expect(sentAtStart({ timezone: null, zakatDay: null }, at(ASHURA_1448, 5)).zakatSentFor).toBeNull();
  });

  it("so a phone that turns it on is not reminded the same day", () => {
    const zakat = row({ zakatMonth: 1, zakatDay: 10 });
    const now = at(ASHURA_1448, 5);
    const sent = sentAtStart({ timezone: zakat.timezone, zakatDay: { month: 1, day: 10 } }, now);
    expect(pushesDue([{ ...zakat, ...sent }], now)).toEqual([]);
  });

  it("counts a Ramadan less than a week away, or here, as sent", () => {
    expect(sentAtStart({ timezone: null, zakatDay: null }, at(addDays(RAMADAN_1448, -5), 5)).ramadanSentFor).toBe(1448);
    expect(sentAtStart({ timezone: null, zakatDay: null }, at(addDays(RAMADAN_1448, 3), 5)).ramadanSentFor).toBe(1448);
    expect(sentAtStart({ timezone: null, zakatDay: null }, at(addDays(RAMADAN_1448, -30), 5)).ramadanSentFor).toBeNull();
  });
});

describe("pushMessage", () => {
  it("speaks the phone's language and opens its home page", () => {
    const en = pushMessage("zakat", "en");
    expect(en).toMatchObject({ url: "/", tag: "zakat" });
    expect(en.title.length).toBeGreaterThan(0);
    const ar = pushMessage("ramadan", "ar");
    expect(ar.url).toBe("/ar");
    expect(ar.tag).toBe("ramadan");
    expect(ar.title).not.toBe(pushMessage("ramadan", "en").title);
  });

  it("never carries an amount", () => {
    for (const locale of ["en", "ar", "ur", "bn", "id", "ms", "tr", "fr"] as const) {
      for (const kind of ["zakat", "ramadan"] as const) {
        const m = pushMessage(kind, locale);
        expect(`${m.title} ${m.body}`).not.toMatch(/\{|\}/);
        expect(JSON.stringify(m).length).toBeLessThan(1000);
      }
    }
  });
});
