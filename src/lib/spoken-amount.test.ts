import { describe, expect, it } from "vitest";
import { VOICE_EN } from "@/components/SpeakAmount";
import type { Locale } from "@/i18n/config";
import en from "@/i18n/messages/en";
import { parseSpokenAmount, speechLang } from "./spoken-amount";

function heard(locale: Locale, decimal: "." | "," = ".") {
  return (text: string) => parseSpokenAmount(text, locale, decimal);
}

describe("parseSpokenAmount: English", () => {
  const en = heard("en");
  it.each([
    ["25,000", 25_000],
    ["25000 dollars", 25_000],
    ["$1,250.50", 1250.5],
    ["twenty five thousand", 25_000],
    ["twenty-five thousand three hundred", 25_300],
    ["2.5 million", 2_500_000],
    ["two and a half million", 2_500_000],
    ["half a million", 500_000],
    ["a million and a half", 1_500_000],
    ["a hundred and fifty thousand", 150_000],
    ["fifteen hundred", 1500],
    ["2 lakh 50 thousand", 250_000],
    ["two lakh fifty thousand rupees", 250_000],
    ["1 crore 20 lakh", 12_000_000],
    ["one point five million", 1_500_000],
    ["25k", 25_000],
    ["one thousand million", 1_000_000_000],
    ["I have about 18,000 in the bank.", 18_000],
    ["zero", 0],
  ])("%s → %d", (text, n) => {
    expect(en(text)).toBe(n);
  });

  it("is null when no number was said", () => {
    expect(en("")).toBeNull();
    expect(en("hello there")).toBeNull();
    expect(en("a lot")).toBeNull();
  });
});

describe("parseSpokenAmount: Urdu", () => {
  const ur = heard("ur");
  it.each([
    ["25 ہزار", 25_000],
    ["پچیس ہزار روپے", 25_000],
    ["دو لاکھ پچاس ہزار", 250_000],
    ["ڈیڑھ لاکھ", 150_000],
    ["ڈھائی ہزار", 2500],
    ["ساڑھے تین لاکھ", 350_000],
    ["سوا لاکھ", 125_000],
    ["پونے دو لاکھ", 175_000],
    ["۲۵۰۰۰ روپے", 25_000],
    ["پانچ سو", 500],
    ["ایک کروڑ", 10_000_000],
    ["twenty thousand", 20_000],
  ])("%s → %d", (text, n) => {
    expect(ur(text)).toBe(n);
  });
});

describe("parseSpokenAmount: Arabic", () => {
  const ar = heard("ar");
  it.each([
    ["خمسة آلاف", 5000],
    ["٢٥٠٠٠", 25_000],
    ["٢٥٫٥", 25.5],
    ["ألفين", 2000],
    ["مليون ونصف", 1_500_000],
    ["نصف مليون", 500_000],
    ["خمسة وعشرون ألف", 25_000],
    ["ثلاثمائة ألف", 300_000],
    ["مئتان", 200],
    ["عشرة آلاف ريال", 10_000],
    ["أحد عشر ألف", 11_000],
  ])("%s → %d", (text, n) => {
    expect(ar(text)).toBe(n);
  });
});

describe("parseSpokenAmount: Bengali", () => {
  const bn = heard("bn");
  it.each([
    ["২৫০০০ টাকা", 25_000],
    ["পঁচিশ হাজার", 25_000],
    ["দেড় লাখ", 150_000],
    ["পাঁচশো", 500],
    ["একশ", 100],
    ["দুই লাখ পঞ্চাশ হাজার", 250_000],
    ["সাড়ে তিন হাজার", 3500],
  ])("%s → %d", (text, n) => {
    expect(bn(text)).toBe(n);
  });
});

describe("parseSpokenAmount: Indonesian and Malay", () => {
  const id = heard("id", ",");
  const ms = heard("ms", ".");
  it.each([
    ["25.000", 25_000],
    ["Rp1.500.000", 1_500_000],
    ["1,5 juta", 1_500_000],
    ["dua puluh lima ribu", 25_000],
    ["seratus ribu", 100_000],
    ["satu setengah juta", 1_500_000],
    ["dua belas juta", 12_000_000],
    ["seribu lima ratus", 1500],
    ["dua ratus lima puluh ribu", 250_000],
    ["seratus lima puluh ribu rupiah", 150_000],
  ])("id: %s → %d", (text, n) => {
    expect(id(text)).toBe(n);
  });
  it.each([
    ["lapan ribu ringgit", 8000],
    ["RM 2,500", 2500],
    ["sejuta", 1_000_000],
  ])("ms: %s → %d", (text, n) => {
    expect(ms(text)).toBe(n);
  });
});

describe("parseSpokenAmount: Turkish", () => {
  const tr = heard("tr", ",");
  it.each([
    ["25 bin", 25_000],
    ["25.000 TL", 25_000],
    ["iki buçuk milyon", 2_500_000],
    ["yüz bin", 100_000],
    ["on beş bin", 15_000],
    ["İki yüz elli bin lira", 250_000],
    ["yarım milyon", 500_000],
  ])("%s → %d", (text, n) => {
    expect(tr(text)).toBe(n);
  });
});

describe("parseSpokenAmount: French", () => {
  const fr = heard("fr", ",");
  it.each([
    ["25 000 euros", 25_000],
    ["25 000 €", 25_000],
    ["vingt-cinq mille", 25_000],
    ["quatre-vingt mille", 80_000],
    ["quatre-vingt-dix-neuf", 99],
    ["soixante et onze", 71],
    ["deux millions et demi", 2_500_000],
    ["cent mille", 100_000],
    ["1,5 million", 1_500_000],
    ["deux cent cinquante mille", 250_000],
    ["mille deux cents", 1200],
    ["un million", 1_000_000],
  ])("%s → %d", (text, n) => {
    expect(fr(text)).toBe(n);
  });

  it("leaves a word that only looks like a number in another language", () => {
    // Turkish "on" is ten; in French it is "one" (the pronoun).
    expect(fr("on a vingt mille")).toBe(20_000);
  });
});

describe("speechLang", () => {
  it("uses the phone's own accent of the page's language", () => {
    expect(speechLang("en", "en-IN")).toBe("en-IN");
    expect(speechLang("fr", "fr-CA")).toBe("fr-CA");
    expect(speechLang("ur", "en-PK")).toBe("ur-PK");
    expect(speechLang("ar", null)).toBe("ar-SA");
    expect(speechLang("bn", "bn")).toBe("bn-BD");
  });
});

describe("the microphone's words", () => {
  it("are the same on English-only pages as on the English site", () => {
    expect(VOICE_EN).toEqual(en.common.voice);
  });
});
