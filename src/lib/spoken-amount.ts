/**
 * An amount as someone said it, from the words a phone's speech recognition
 * gives back: "25,000", "2 lakh 50 thousand", "ڈیڑھ لاکھ", "dua puluh lima
 * ribu", "deux millions et demi". Digits in any script; the words for
 * numbers and their sizes in each of Mizan's languages, with English too;
 * and the halves and quarters people say ("ساڑھے تین لاکھ", "iki buçuk
 * milyon"). Other words, such as the currency, are passed over. Pure.
 */
import type { Locale } from "@/i18n/config";
import { parseAmount, westernDigits, type DecimalMark } from "./calculator";

type Word =
  /** A number: 5, 20, 1.5 ("ڈیڑھ"). */
  | { kind: "value"; n: number }
  /** A hundred, multiplying what came before: "five hundred". */
  | { kind: "hundred" }
  /** A size: thousand, lakh, million. `count` for a word that is two of them ("ألفين"). */
  | { kind: "scale"; n: number; count?: number }
  /** Malay and Indonesian "puluh": the digit before it, ten times. */
  | { kind: "tens" }
  /** Malay and Indonesian "belas": the digit before it, plus ten. */
  | { kind: "teen" }
  /** A half or quarter on the number that follows: "ساڑھے", "سوا", "پونے". */
  | { kind: "next"; add: number }
  /** A half: of the size just said ("deux millions et demi"), or on the number before ("iki buçuk"). */
  | { kind: "half" }
  /** "a" or "an": one, before a hundred or a size. */
  | { kind: "a" }
  /** "point": decimal digits follow. */
  | { kind: "point" }
  /** French "vingt", which after "quatre" makes eighty. */
  | { kind: "vingt" };

const v = (n: number): Word => ({ kind: "value", n });
const scale = (n: number, count?: number): Word => ({ kind: "scale", n, count });
const HUNDRED: Word = { kind: "hundred" };
const HALF: Word = { kind: "half" };

function values(list: [string, number][]): [string, Word][] {
  return list.map(([word, n]) => [word, v(n)]);
}

const EN: [string, Word][] = [
  ...values([
    ["zero", 0], ["one", 1], ["two", 2], ["three", 3], ["four", 4], ["five", 5], ["six", 6], ["seven", 7],
    ["eight", 8], ["nine", 9], ["ten", 10], ["eleven", 11], ["twelve", 12], ["thirteen", 13], ["fourteen", 14],
    ["fifteen", 15], ["sixteen", 16], ["seventeen", 17], ["eighteen", 18], ["nineteen", 19], ["twenty", 20],
    ["thirty", 30], ["forty", 40], ["fifty", 50], ["sixty", 60], ["seventy", 70], ["eighty", 80], ["ninety", 90],
  ]),
  ["hundred", HUNDRED], ["hundreds", HUNDRED],
  ["thousand", scale(1e3)], ["thousands", scale(1e3)], ["k", scale(1e3)], ["grand", scale(1e3)],
  ["lakh", scale(1e5)], ["lakhs", scale(1e5)], ["lac", scale(1e5)], ["lacs", scale(1e5)], ["lakh's", scale(1e5)],
  ["crore", scale(1e7)], ["crores", scale(1e7)],
  ["million", scale(1e6)], ["millions", scale(1e6)], ["billion", scale(1e9)], ["billions", scale(1e9)],
  ["half", HALF], ["a", { kind: "a" }], ["an", { kind: "a" }], ["point", { kind: "point" }],
];

const AR: [string, Word][] = [
  ...values([
    ["صفر", 0], ["واحد", 1], ["واحدة", 1], ["أحد", 1], ["اثنان", 2], ["اثنين", 2], ["اثنتان", 2], ["اثنتين", 2],
    ["اثنا", 2], ["ثلاثة", 3], ["ثلاث", 3], ["أربعة", 4], ["أربع", 4], ["خمسة", 5], ["خمس", 5], ["ستة", 6],
    ["ست", 6], ["سبعة", 7], ["سبع", 7], ["ثمانية", 8], ["ثماني", 8], ["ثمان", 8], ["تسعة", 9], ["تسع", 9],
    ["عشرة", 10], ["عشر", 10], ["عشرون", 20], ["عشرين", 20], ["ثلاثون", 30], ["ثلاثين", 30], ["أربعون", 40],
    ["أربعين", 40], ["خمسون", 50], ["خمسين", 50], ["ستون", 60], ["ستين", 60], ["سبعون", 70], ["سبعين", 70],
    ["ثمانون", 80], ["ثمانين", 80], ["تسعون", 90], ["تسعين", 90], ["مائتان", 200], ["مائتين", 200],
    ["مئتان", 200], ["مئتين", 200],
  ]),
  ["مائة", HUNDRED], ["مئة", HUNDRED],
  ["ألف", scale(1e3)], ["آلاف", scale(1e3)], ["ألفا", scale(1e3)], ["ألفان", scale(1e3, 2)], ["ألفين", scale(1e3, 2)],
  ["مليون", scale(1e6)], ["ملايين", scale(1e6)], ["مليونان", scale(1e6, 2)], ["مليونين", scale(1e6, 2)],
  ["مليار", scale(1e9)], ["مليارات", scale(1e9)],
  ["نصف", HALF],
];

const UR: [string, Word][] = [
  ...values([
    ["صفر", 0], ["ایک", 1], ["دو", 2], ["تین", 3], ["چار", 4], ["پانچ", 5], ["چھ", 6], ["چھے", 6], ["سات", 7],
    ["آٹھ", 8], ["نو", 9], ["دس", 10], ["گیارہ", 11], ["بارہ", 12], ["تیرہ", 13], ["چودہ", 14], ["پندرہ", 15],
    ["سولہ", 16], ["سترہ", 17], ["اٹھارہ", 18], ["انیس", 19], ["بیس", 20], ["پچیس", 25], ["تیس", 30],
    ["پینتیس", 35], ["چالیس", 40], ["پینتالیس", 45], ["پچاس", 50], ["پچپن", 55], ["ساٹھ", 60], ["پینسٹھ", 65],
    ["ستر", 70], ["پچھتر", 75], ["اسی", 80], ["پچاسی", 85], ["نوے", 90], ["پچانوے", 95],
    ["ڈیڑھ", 1.5], ["ڈھائی", 2.5], ["آدھا", 0.5], ["آدھے", 0.5],
  ]),
  ["سو", HUNDRED],
  ["ہزار", scale(1e3)], ["لاکھ", scale(1e5)], ["کروڑ", scale(1e7)], ["ارب", scale(1e9)],
  ["ساڑھے", { kind: "next", add: 0.5 }], ["سوا", { kind: "next", add: 0.25 }], ["پونے", { kind: "next", add: -0.25 }],
];

const BN: [string, Word][] = [
  ...values([
    ["শূন্য", 0], ["এক", 1], ["দুই", 2], ["দু", 2], ["তিন", 3], ["চার", 4], ["পাঁচ", 5], ["ছয়", 6], ["ছয়", 6],
    ["সাত", 7], ["আট", 8], ["নয়", 9], ["নয়", 9], ["দশ", 10], ["এগারো", 11], ["বারো", 12], ["তেরো", 13],
    ["চৌদ্দ", 14], ["পনেরো", 15], ["ষোল", 16], ["ষোলো", 16], ["সতেরো", 17], ["আঠারো", 18], ["উনিশ", 19],
    ["বিশ", 20], ["কুড়ি", 20], ["পঁচিশ", 25], ["ত্রিশ", 30], ["তিরিশ", 30], ["চল্লিশ", 40], ["পঞ্চাশ", 50],
    ["ষাট", 60], ["সত্তর", 70], ["আশি", 80], ["নব্বই", 90], ["দেড়", 1.5], ["আড়াই", 2.5], ["আধা", 0.5],
  ]),
  ["শ", HUNDRED], ["শো", HUNDRED], ["শত", HUNDRED],
  ["হাজার", scale(1e3)], ["লাখ", scale(1e5)], ["লক্ষ", scale(1e5)], ["কোটি", scale(1e7)],
  ["সাড়ে", { kind: "next", add: 0.5 }], ["সোয়া", { kind: "next", add: 0.25 }], ["পৌনে", { kind: "next", add: -0.25 }],
];

const MALAY: [string, Word][] = [
  ...values([
    ["nol", 0], ["kosong", 0], ["satu", 1], ["dua", 2], ["tiga", 3], ["empat", 4], ["lima", 5], ["enam", 6],
    ["tujuh", 7], ["delapan", 8], ["lapan", 8], ["sembilan", 9], ["sepuluh", 10], ["sebelas", 11],
    ["seratus", 100], ["setengah", 0.5], ["separuh", 0.5],
  ]),
  ["puluh", { kind: "tens" }], ["belas", { kind: "teen" }], ["ratus", HUNDRED],
  ["ribu", scale(1e3)], ["seribu", scale(1e3, 1)], ["juta", scale(1e6)], ["sejuta", scale(1e6, 1)],
  ["miliar", scale(1e9)], ["milyar", scale(1e9)], ["bilion", scale(1e9)],
];

const TR: [string, Word][] = [
  ...values([
    ["sıfır", 0], ["bir", 1], ["iki", 2], ["üç", 3], ["dört", 4], ["beş", 5], ["altı", 6], ["yedi", 7],
    ["sekiz", 8], ["dokuz", 9], ["on", 10], ["yirmi", 20], ["otuz", 30], ["kırk", 40], ["elli", 50],
    ["altmış", 60], ["yetmiş", 70], ["seksen", 80], ["doksan", 90], ["yarım", 0.5],
  ]),
  ["yüz", HUNDRED], ["bin", scale(1e3)], ["milyon", scale(1e6)], ["milyar", scale(1e9)], ["buçuk", HALF],
];

const FR: [string, Word][] = [
  ...values([
    ["zéro", 0], ["un", 1], ["une", 1], ["deux", 2], ["trois", 3], ["quatre", 4], ["cinq", 5], ["six", 6],
    ["sept", 7], ["huit", 8], ["neuf", 9], ["dix", 10], ["onze", 11], ["douze", 12], ["treize", 13],
    ["quatorze", 14], ["quinze", 15], ["seize", 16], ["trente", 30], ["quarante", 40], ["cinquante", 50],
    ["soixante", 60],
  ]),
  ["vingt", { kind: "vingt" }], ["vingts", { kind: "vingt" }],
  ["cent", HUNDRED], ["cents", HUNDRED], ["mille", scale(1e3)], ["million", scale(1e6)], ["millions", scale(1e6)],
  ["milliard", scale(1e9)], ["milliards", scale(1e9)], ["demi", HALF], ["demie", HALF],
];

/**
 * One spelling for words that can be written several ways: Arabic and
 * Urdu letters that look alike, short vowels, and Bengali's two ways of
 * writing the same letter.
 */
function canon(word: string): string {
  return word
    .normalize("NFC")
    .replace(/[ً-ٰٟـ‌‍]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/[ىیۍ]/g, "ي")
    .replace(/ک/g, "ك")
    .replace(/[ہۀة]/g, "ه")
    .replace(/^[^\p{L}\p{N}\p{M}]+|[^\p{L}\p{N}\p{M}]+$/gu, "");
}

function table(...lists: [string, Word][][]): Map<string, Word> {
  return new Map(lists.flat().map(([word, w]) => [canon(word), w]));
}

const TABLES: Record<Locale, Map<string, Word>> = {
  en: table(EN),
  ar: table(AR),
  ur: table(UR),
  bn: table(BN),
  id: table(MALAY),
  ms: table(MALAY),
  tr: table(TR),
  fr: table(FR),
};

const ARABIC_HUNDREDS = [canon("مائة"), canon("مئة")];
const BENGALI_HUNDREDS = ["শো", "শত", "শ"].map(canon);

/** A word in this language's numbers, then in English's. */
function lookup(word: string, locale: Locale): Word | undefined {
  const own = TABLES[locale];
  const found = own.get(word) ?? TABLES.en.get(word);
  if (found) return found;
  // Arabic: "and" is a prefix ("وخمسون"); hundreds are written as one word ("ثلاثمائة").
  if (/^و./.test(word)) {
    const rest = lookup(word.slice(1), locale);
    if (rest) return rest;
  }
  for (const suffix of [...ARABIC_HUNDREDS, ...BENGALI_HUNDREDS]) {
    if (word.length > suffix.length && word.endsWith(suffix)) {
      const unit = own.get(word.slice(0, -suffix.length));
      if (unit?.kind === "value" && unit.n >= 1 && unit.n <= 9) return v(unit.n * 100);
    }
  }
  return undefined;
}

/** Bengali and Devanagari digits too, which `westernDigits` leaves alone. */
function asciiDigits(text: string): string {
  return westernDigits(text)
    .replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6))
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966));
}

/** A number written in digits, with any currency stuck to it: "Rs.25,000", "25k", "1,5". */
function numeric(token: string, decimal: DecimalMark): Word | undefined {
  const thousands = /\dk$/.test(token);
  const digits = token.replace(/[^\d.,]/g, "").replace(/^[.,]+|[.,]+$/g, "");
  if (!/\d/.test(digits)) return undefined;
  const n = /^0+([.,]0+)?$/.test(digits) ? 0 : parseAmount(digits, decimal);
  if (n === 0 && !/^0/.test(digits)) return undefined;
  return v(thousands ? n * 1000 : n);
}

const MAX = 1e12;

/**
 * The amount in what was said, or null when no number was. `locale` is the
 * page's language; `decimal` its decimal mark, which settles "1.500".
 */
export function parseSpokenAmount(text: string, locale: Locale, decimal: DecimalMark = "."): number | null {
  const spaced = asciiDigits(text)
    // "25 000": digits grouped with spaces, as French writes them.
    .replace(/(\d)[\s  ](?=\d{3}(?!\d))/g, "$1");
  const lower = locale === "tr" ? spaced.toLocaleLowerCase("tr") : spaced.toLowerCase();
  const tokens = lower
    .split(/[\s  ،;:!?"«»“”()/]+|(?<!\d)-|-(?!\d)/)
    .map(canon)
    .filter(Boolean);

  let total = 0;
  let current = 0;
  let biggest = 0;
  let lastScale = 0;
  let lastUnit = 0;
  let pending = 0;
  let place = 0;
  let heard = false;

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    const w = /\d/.test(token) ? numeric(token, decimal) : lookup(token, locale);
    if (!w) continue;
    switch (w.kind) {
      case "value":
        if (place && Number.isInteger(w.n) && w.n < 10) {
          current += w.n * place;
          place /= 10;
        } else {
          place = 0;
          current += w.n + pending;
          pending = 0;
          lastUnit = w.n;
        }
        heard = true;
        break;
      case "vingt": {
        const quatre = tokens[i - 1] === "quatre";
        current += quatre ? 76 : 20 + pending;
        pending = 0;
        lastUnit = quatre ? 80 : 20;
        heard = true;
        break;
      }
      case "hundred":
        current = (current || 1 + pending) * 100;
        pending = 0;
        place = 0;
        heard = true;
        break;
      case "scale": {
        if (w.n > biggest && total > 0 && current === 0 && !pending) {
          // A bigger size of all that came before: "one thousand million".
          total *= w.n;
        } else {
          const group = current || (w.count ?? 1) + pending;
          total = w.n > biggest ? (total + group) * w.n : total + group * w.n;
        }
        biggest = Math.max(biggest, w.n);
        current = 0;
        pending = 0;
        place = 0;
        lastScale = w.n;
        heard = true;
        break;
      }
      case "tens":
        if (lastUnit > 0 && lastUnit < 10) current += lastUnit * 9;
        lastUnit = 0;
        break;
      case "teen":
        if (lastUnit > 0 && lastUnit < 10) current += 10;
        lastUnit = 0;
        break;
      case "next":
        pending += w.add;
        break;
      case "half":
        if (current === 0 && lastScale) total += lastScale / 2;
        else current += 0.5;
        heard = true;
        break;
      case "a": {
        const next = tokens[i + 1] ? lookup(tokens[i + 1], locale) : undefined;
        if (current === 0 && (next?.kind === "hundred" || next?.kind === "scale")) current = 1;
        break;
      }
      case "point":
        if (heard) place = 0.1;
        break;
    }
  }

  if (!heard) return null;
  const n = Math.round((total + current) * 100) / 100;
  return Number.isFinite(n) && n >= 0 ? Math.min(n, MAX) : null;
}

/** BCP 47 tags speech recognition knows, for each language: the phone's own if it speaks it. */
const SPEECH_LANG: Record<Locale, string> = {
  en: "en-US",
  ar: "ar-SA",
  ur: "ur-PK",
  bn: "bn-BD",
  id: "id-ID",
  ms: "ms-MY",
  tr: "tr-TR",
  fr: "fr-FR",
};

export function speechLang(locale: Locale, browser?: string | null): string {
  if (browser && /^[a-z]{2,3}-[A-Za-z]{2}$/.test(browser) && browser.split("-")[0].toLowerCase() === locale) {
    return browser;
  }
  return SPEECH_LANG[locale];
}
