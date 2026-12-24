import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { FaqList } from "@/components/public/LandingView";
import {
  LOCALE_INFO,
  fmt,
  languageAlternates,
  localePath,
  type Locale,
} from "@/i18n/config";
import { messagesFor } from "@/i18n/messages";
import { currencyName } from "@/lib/currencies";
import { CALC_CURRENCIES } from "@/lib/calculator";
import { gramsText, nisabGrams, usesTolaNisab } from "@/lib/nisab";
import { TOLA_GRAMS, usesTola } from "@/lib/metals";
import { formatMoney } from "@/lib/money";
import { getMetalPrices, type MetalPrices } from "@/lib/price-fetch";
import ShareButton from "@/components/public/ShareButton";
import { localRule } from "@/content/local-rules";

/** Currencies shown first on the index, the page language's own on top. */
const POPULAR = [
  "USD",
  "GBP",
  "EUR",
  "CAD",
  "AUD",
  "SAR",
  "AED",
  "QAR",
  "KWD",
  "PKR",
  "INR",
  "BDT",
  "MYR",
  "IDR",
  "TRY",
  "EGP",
  "NGN",
  "ZAR",
];
const HOME_CURRENCY: Record<Exclude<Locale, "en">, string> = {
  ar: "SAR",
  ur: "PKR",
  bn: "BDT",
  id: "IDR",
  ms: "MYR",
  tr: "TRY",
  fr: "EUR",
};

export function currencyParams(): { currency: string }[] {
  return CALC_CURRENCIES.map((c) => ({ currency: c.toLowerCase() }));
}

/** Only the lowercase codes the pages are published under; /nisab/USD is a 404. */
export function isNisabCurrency(code: string): boolean {
  return (
    code === code.toLowerCase() &&
    (CALC_CURRENCIES as readonly string[]).includes(code.toUpperCase())
  );
}


/** Nisab in money, by the weights this currency is reckoned by. */
function nisabOf(prices: MetalPrices, code: string) {
  const grams = nisabGrams(code);
  return {
    silver: grams.silver * prices.silverPricePerGram,
    gold: grams.gold * prices.goldPricePerGram,
  };
}

export function nisabIndexMetadata(locale: Locale): Metadata {
  const m = messagesFor(locale).nisabPage;
  const url = localePath(locale, "/nisab");
  return {
    title: { absolute: m.indexMetaTitle },
    description: m.indexMetaDescription,
    alternates: { canonical: url, languages: languageAlternates("/nisab") },
    openGraph: {
      title: m.indexMetaTitle,
      description: m.indexMetaDescription,
      url,
    },
  };
}

export async function nisabCurrencyMetadata(
  locale: Locale,
  code: string,
): Promise<Metadata> {
  const m = messagesFor(locale).nisabPage;
  const path = `/nisab/${code.toLowerCase()}`;
  const url = localePath(locale, path);
  const prices = await getMetalPrices(code);
  const intl = LOCALE_INFO[locale].intl;
  const values = prices ? nisabOf(prices, code) : null;
  const grams = nisabGrams(code);
  const title = fmt(m.currencyMetaTitle, {
    currency: currencyName(code, locale),
    code,
  });
  const description = values
    ? fmt(m.currencyMetaDescription, {
        currency: currencyName(code, locale),
        silver: formatMoney(values.silver, code, intl),
        gold: formatMoney(values.gold, code, intl),
        silverGrams: gramsText(grams.silver, intl),
        goldGrams: gramsText(grams.gold, intl),
      })
    : m.indexMetaDescription;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url, languages: languageAlternates(path) },
    openGraph: { title, description, url },
  };
}

function AsOf({ prices, locale }: { prices: MetalPrices; locale: Locale }) {
  const m = messagesFor(locale).nisabPage;
  return (
    <p className="text-xs leading-relaxed text-sage">
      {fmt(m.asOf, {
        source: prices.source,
        when:
          new Date(prices.asOf).toLocaleString(LOCALE_INFO[locale].intl, {
            dateStyle: "medium",
            timeStyle: "short",
            timeZone: "UTC",
          }) + " UTC",
      })}
    </p>
  );
}

/** Today's nisab in the most-used currencies, with links to every currency. */
export async function NisabIndexView({ locale }: { locale: Locale }) {
  const all = messagesFor(locale);
  const m = all.nisabPage;
  const intl = LOCALE_INFO[locale].intl;
  const home = locale === "en" ? POPULAR[0] : HOME_CURRENCY[locale];
  const order = [home, ...POPULAR.filter((c) => c !== home)];
  const rows = await Promise.all(
    order.map(async (c) => [c, await getMetalPrices(c)] as const),
  );
  const anyPrices = rows.find(([, p]) => p)?.[1] ?? null;

  return (
    <div className="min-h-screen">
      <SiteHeader locale={locale} />
      <main className="mx-auto max-w-4xl px-5 pb-16 pt-6 md:px-10">
        <header className="max-w-2xl">
          <h1 className="font-serif text-4xl leading-tight text-ink sm:text-5xl">
            {m.indexTitle}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-sage">
            {m.indexLede}
          </p>
        </header>

        <div
          className="card mt-10 overflow-x-auto p-0"
          tabIndex={0}
          role="region"
          aria-label={m.indexTitle}
        >
          {/* On a phone each currency is a row of its own, its two figures
              under its name with their labels, so nothing hides off to the
              side; from the sm breakpoint up, a plain table. */}
          <table className="block w-full text-start text-sm sm:table sm:min-w-[30rem]">
            <thead className="hidden border-b border-mist bg-mist/30 text-xs text-sage sm:table-header-group">
              <tr>
                <th className="px-4 py-3 text-start font-medium">
                  {m.tableCurrency}
                </th>
                <th className="px-4 py-3 text-end font-medium">
                  {m.tableSilver}
                </th>
                <th className="px-4 py-3 text-end font-medium">
                  {m.tableGold}
                </th>
              </tr>
            </thead>
            <tbody className="block sm:table-row-group">
              {rows.map(([code, prices]) => {
                const values = prices ? nisabOf(prices, code) : null;
                return (
                  <tr
                    key={code}
                    className="grid grid-cols-2 gap-x-4 border-b border-mist/70 px-4 pb-3 last:border-0 sm:table-row sm:p-0"
                  >
                    <td className="col-span-2 sm:px-4 sm:py-1">
                      <Link
                        href={localePath(
                          locale,
                          `/nisab/${code.toLowerCase()}`,
                        )}
                        className="inline-flex min-h-[44px] items-center text-pine hover:underline"
                      >
                        {currencyName(code, locale)}
                      </Link>{" "}
                      <span className="text-xs text-sage">{code}</span>
                    </td>
                    <td className="text-ink nums sm:px-4 sm:py-3 sm:text-end">
                      <span className="block text-xs text-sage sm:hidden">{m.tableSilver}</span>
                      {values ? formatMoney(values.silver, code, intl) : "—"}
                    </td>
                    <td className="text-ink nums sm:px-4 sm:py-3 sm:text-end">
                      <span className="block text-xs text-sage sm:hidden">{m.tableGold}</span>
                      {values ? formatMoney(values.gold, code, intl) : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="mt-3">
          {anyPrices ? (
            <AsOf prices={anyPrices} locale={locale} />
          ) : (
            <p className="text-sm text-warn">{m.unavailable}</p>
          )}
        </div>

        <p className="mt-8 max-w-2xl leading-relaxed text-sage">
          {m.explainer}
        </p>
        <Link
          href={localePath(locale, "/calculator")}
          className="btn-primary mt-6"
        >
          {all.landing.ctaCalculate}
        </Link>

        <section className="mt-16" aria-labelledby="all-currencies">
          <h2 id="all-currencies" className="font-serif text-2xl text-ink">
            {m.allCurrencies}
          </h2>
          <CurrencyLinks locale={locale} />
        </section>
      </main>
      <SiteFooter locale={locale} path="/nisab" />
    </div>
  );
}

function CurrencyLinks({
  locale,
  except,
}: {
  locale: Locale;
  except?: string;
}) {
  return (
    <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-3 md:grid-cols-4">
      {CALC_CURRENCIES.filter((c) => c !== except).map((c) => (
        <li key={c}>
          <Link
            href={localePath(locale, `/nisab/${c.toLowerCase()}`)}
            className="text-sage hover:text-ink"
          >
            {currencyName(c, locale)} <span className="text-xs">({c})</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Today's nisab in one currency. */
export async function NisabCurrencyView({
  locale,
  code,
}: {
  locale: Locale;
  code: string;
}) {
  const all = messagesFor(locale);
  const m = all.nisabPage;
  const intl = LOCALE_INFO[locale].intl;
  const prices = await getMetalPrices(code);
  const values = prices ? nisabOf(prices, code) : null;
  const grams = nisabGrams(code);
  const name = currencyName(code, locale);
  const money = (n: number) => formatMoney(n, code, intl);
  // What people there are told beside the nisab, in this language or English.
  const local = localRule(code, locale);
  const country = local ? (new Intl.DisplayNames([intl], { type: "region" }).of(local.region) ?? local.region) : "";

  return (
    <div className="min-h-screen">
      <SiteHeader locale={locale} />
      <main className="mx-auto max-w-4xl px-5 pb-16 pt-6 md:px-10">
        <header className="max-w-2xl">
          <p className="eyebrow">
            <Link
              href={localePath(locale, "/nisab")}
              className="hover:text-ink"
            >
              {all.common.footer.nisab}
            </Link>
          </p>
          <h1 className="mt-2 font-serif text-4xl leading-tight text-ink sm:text-5xl">
            {fmt(m.currencyTitle, { currency: name })}
          </h1>
        </header>

        {values && prices ? (
          <>
            <dl className="mt-10 grid gap-4 sm:grid-cols-2">
              <div className="card p-6">
                <dt className="eyebrow">{fmt(m.silverLabel, { grams: gramsText(grams.silver, intl) })}</dt>
                <dd className="mt-2 font-serif text-4xl text-ink nums">
                  {money(values.silver)}
                </dd>
                <dd className="mt-2 text-sm text-sage">
                  {all.calc.silverPerGram}:{" "}
                  <span className="nums">
                    {money(prices.silverPricePerGram)}
                  </span>
                </dd>
              </div>
              <div className="card p-6">
                <dt className="eyebrow">{fmt(m.goldLabel, { grams: gramsText(grams.gold, intl) })}</dt>
                <dd className="mt-2 font-serif text-4xl text-ink nums">
                  {money(values.gold)}
                </dd>
                <dd className="mt-2 text-sm text-sage">
                  {all.calc.goldPerGram}:{" "}
                  <span className="nums">{money(prices.goldPricePerGram)}</span>
                </dd>
              </div>
            </dl>
            {usesTola(code) ? (
              <p className="mt-3 text-sm text-ink nums">
                {fmt(all.calc.tolaLine, {
                  gold: money(prices.goldPricePerGram * TOLA_GRAMS),
                  silver: money(prices.silverPricePerGram * TOLA_GRAMS),
                })}
              </p>
            ) : null}
            {usesTolaNisab(code) ? (
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-sage">
                {fmt(all.calc.tolaNisab, {
                  silver: gramsText(grams.silver, intl),
                  gold: gramsText(grams.gold, intl),
                })}
              </p>
            ) : null}
            <div className="mt-3">
              <AsOf prices={prices} locale={locale} />
            </div>
            <div className="mt-6">
              <ShareButton
                label={m.share}
                text={fmt(m.shareText, {
                  currency: name,
                  silver: money(values.silver),
                  gold: money(values.gold),
                })}
                path={localePath(locale, `/nisab/${code.toLowerCase()}`)}
                labels={all.common.share}
              />
            </div>
          </>
        ) : (
          <p className="mt-10 border border-warn/40 bg-warn/5 px-4 py-3 text-sm text-ink">
            {m.unavailable}
          </p>
        )}

        <p className="mt-8 max-w-2xl leading-relaxed text-sage">
          {m.explainer}
        </p>
        {local ? (
          <section className="mt-8 max-w-2xl border-s-2 border-brass/60 ps-4" aria-labelledby="local-practice">
            <h2 id="local-practice" className="font-serif text-xl text-ink">
              {fmt(m.localTitle, { country })}
              {local.english ? all.common.inEnglish : ""}
            </h2>
            <p className="mt-2 text-base leading-relaxed text-ink" lang={local.english ? "en" : undefined}>
              {local.text}
            </p>
          </section>
        ) : null}
        <Link
          href={`${localePath(locale, "/calculator")}?currency=${code}`}
          className="btn-primary mt-6"
        >
          {fmt(m.cta, { code })}
        </Link>

        <section className="mt-16 max-w-3xl" aria-labelledby="nisab-faq">
          <h2 id="nisab-faq" className="font-serif text-2xl text-ink">
            {all.landing.questionsTitle}
          </h2>
          <FaqList items={all.faq.slice(0, 3)} />
        </section>

        <section className="mt-16" aria-labelledby="other-currencies">
          <h2 id="other-currencies" className="font-serif text-2xl text-ink">
            {m.otherCurrencies}
          </h2>
          <CurrencyLinks locale={locale} except={code} />
        </section>
      </main>
      <SiteFooter locale={locale} path={`/nisab/${code.toLowerCase()}`} />
    </div>
  );
}
