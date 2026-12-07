/**
 * What people are told about zakat where a currency is spent, beside the
 * nisab: the State Bank's deduction in Pakistan, the tola in South Asia,
 * income zakat in Malaysia and Indonesia, registered accounts in Canada, the
 * United States and the United Kingdom. Each nisab page shows its own, in the
 * page's language where it is written, else in English. Figures and rulings
 * here are leads to be checked by a scholar, like the rest of Mizan.
 */
import type { Locale } from "@/i18n/config";

export type LocalCurrency = "PKR" | "INR" | "BDT" | "MYR" | "IDR" | "CAD" | "USD" | "GBP";

interface LocalRule {
  /** ISO region, for the country's name in the page's language. */
  region: string;
  en: string;
  /** In the languages its readers speak; English elsewhere. */
  in?: Partial<Record<Locale, string>>;
}

export const LOCAL_RULES: Record<LocalCurrency, LocalRule> = {
  PKR: {
    region: "PK",
    en: "Banks deduct zakat at 2.5% from savings accounts on 1 Ramadan when the balance is above the government’s nisab (Rs503,529 for 2026; a new figure is announced each year before Ramadan), unless the account holder has filed a CZ-50 declaration. Many scholars count what the bank deducts as zakat paid on that money: if you follow them, take it off what you owe and give the rest yourself.",
    in: {
      ur: "بینک یکم رمضان کو بچت کھاتوں سے 2.5 فیصد زکوٰۃ کاٹ لیتے ہیں جب بیلنس حکومت کے نصاب سے زیادہ ہو (2026 کے لیے 503,529 روپے؛ ہر سال رمضان سے پہلے نیا نصاب اعلان ہوتا ہے)، سوائے اس کے کہ کھاتے دار نے CZ-50 حلف نامہ جمع کرایا ہو۔ بہت سے علما کے نزدیک بینک جو کاٹتا ہے وہ اسی رقم کی ادا شدہ زکوٰۃ ہے: اگر آپ ان کی رائے پر عمل کرتے ہیں تو اسے اپنی واجب زکوٰۃ میں سے منہا کریں اور باقی خود ادا کریں۔",
    },
  },
  INR: {
    region: "IN",
    en: "Mosques in India announce nisab by the tola: 52.5 tola of silver or 7.5 tola of gold, and the figures above use these weights. No one deducts zakat for you: you work it out and give it yourself.",
    in: {
      ur: "بھارت میں مساجد نصاب تولے سے بتاتی ہیں: ساڑھے باون تولے چاندی یا ساڑھے سات تولے سونا، اور اوپر کی رقمیں انہی وزنوں سے ہیں۔ وہاں کوئی آپ کی زکوٰۃ نہیں کاٹتا: آپ خود حساب لگا کر ادا کرتے ہیں۔",
      bn: "ভারতের মসজিদে নিসাব তোলায় বলা হয়: সাড়ে বায়ান্ন তোলা রূপা বা সাড়ে সাত তোলা সোনা, আর ওপরের হিসাব এই ওজনেই। কেউ আপনার যাকাত কেটে নেয় না: আপনি নিজে হিসাব করে দেন।",
    },
  },
  BDT: {
    region: "BD",
    en: "Mosques in Bangladesh announce nisab as 52.5 bhori (tola) of silver or 7.5 bhori of gold, and the figures above use these weights.",
    in: {
      bn: "বাংলাদেশের মসজিদে নিসাব বলা হয় সাড়ে বায়ান্ন ভরি রূপা বা সাড়ে সাত ভরি সোনা, আর ওপরের হিসাব এই ওজনেই।",
    },
  },
  MYR: {
    region: "MY",
    en: "Zakat on income (zakat pendapatan) is obligatory by fatwa in several states, for example in Selangor since 2001, and is usually paid each month by salary deduction to your state’s zakat body. Zakat paid to it is rebated against your income tax, up to the tax you owe, so give through it to keep the rebate.",
    in: {
      ms: "Zakat pendapatan diwajibkan oleh fatwa di beberapa negeri, contohnya di Selangor sejak 2001, dan biasanya dibayar setiap bulan melalui potongan gaji kepada pusat zakat negeri anda. Zakat yang dibayar kepadanya mendapat rebat cukai pendapatan, setakat cukai yang perlu dibayar, jadi bayarlah melaluinya untuk mendapat rebat itu.",
    },
  },
  IDR: {
    region: "ID",
    en: "Zakat on income (zakat penghasilan) is 2.5% of monthly income once it reaches a nisab, by MUI fatwa No. 3 of 2003. For 2026 BAZNAS set that nisab at Rp7,640,144 a month, from the price of gold, so for income it follows the gold nisab above.",
    in: {
      id: "Zakat penghasilan adalah 2,5% dari penghasilan bulanan yang mencapai nisab, menurut Fatwa MUI No. 3 Tahun 2003. Untuk 2026 BAZNAS menetapkan nisabnya Rp7.640.144 per bulan, berdasarkan harga emas, jadi untuk penghasilan berlaku nisab emas di atas.",
    },
  },
  CAD: {
    region: "CA",
    en: "RRSPs, TFSAs and RESPs have their own lines in the calculator, each with the views scholars hold. Only registered charities can issue tax receipts, and a gift directed to a named family generally cannot be receipted.",
    in: {
      fr: "Les REER, CELI et REEE ont leurs propres lignes dans le calculateur, avec les avis des savants (en anglais pour l’instant). Seuls les organismes de bienfaisance enregistrés peuvent délivrer un reçu fiscal, et un don destiné à une famille nommée ne peut généralement pas en recevoir.",
    },
  },
  USD: {
    region: "US",
    en: "401(k)s, IRAs and Roth IRAs have their own lines in the calculator: the whole balance, or what you could take out after the 10% penalty and tax, as you follow.",
  },
  GBP: {
    region: "GB",
    en: "Workplace pensions and SIPPs have their own lines in the calculator: nothing until you can draw them, or the fund’s zakatable share from how it is invested, as the National Zakat Foundation counts it.",
  },
};

/** The note for this currency in this language, and whether it fell back to English. */
export function localRule(
  code: string,
  locale: Locale,
): { region: string; text: string; english: boolean } | null {
  const rule = LOCAL_RULES[code.toUpperCase() as LocalCurrency];
  if (!rule) return null;
  const own = locale === "en" ? rule.en : rule.in?.[locale];
  return { region: rule.region, text: own ?? rule.en, english: !own && locale !== "en" };
}
