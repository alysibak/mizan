"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { nisabGrams } from "@/lib/nisab";
import { formatPercent } from "@/lib/money";
import { MADHHABS, parseMadhhab, type Madhhab } from "@/lib/madhhab";
import { zakatRate } from "@/lib/zakat";
import type { Settings } from "@/db/schema";
import { CurrencyOptions } from "@/components/public/VisitorCurrency";
import NumberBox from "@/components/NumberBox";
import SettingsGroup from "@/components/SettingsGroup";
import { plural, useAppText, withParts } from "@/components/AppText";
import { METALS_STALE_DAYS, metalsFreshness } from "@/lib/giving-window";
import { inAccountLanguage, sendJson } from "@/lib/client-fetch";
import { readableDay } from "@/lib/dates";
import { fmt, localePath } from "@/i18n/config";
import { nisabWeight } from "@/i18n/app/formats";
import { IconBalance, IconGoldBar, IconTick, IconYear } from "@/components/icons";
import { QUIET_LINK } from "@/components/quiet-link";
import { plainMoney } from "@/components/plain-money";

/** What the price lookup said: where today's prices came from, or why there are none. */
type PriceHint = { source: string; asOf: string } | { error: string };

export default function SettingsForm({ settings }: { settings: Settings }) {
  const router = useRouter();
  const { locale, t, intl, dates } = useAppText();
  const s = t.settings;
  const [busy, setBusy] = useState(false);
  // Which part was saved last, so its "Saved." shows beside its own button.
  const [saved, setSaved] = useState<string | null>(null);
  const [error, setError] = useState<{ part: string; text: string } | null>(null);
  const [part, setPart] = useState("zakat-day");

  // As typed; blank while another currency's prices are on their way.
  const [gold, setGold] = useState(String(settings.goldPricePerGram));
  const [silver, setSilver] = useState(String(settings.silverPricePerGram));
  const [currency, setCurrency] = useState(settings.currency);
  const [madhhab, setMadhhab] = useState<Madhhab>(parseMadhhab(settings.madhhab));
  const [priceHint, setPriceHint] = useState<PriceHint | null>(null);
  const [lookingUp, setLookingUp] = useState(false);
  // No source answered: the prices part opens, for them to be typed.
  const [typePrices, setTypePrices] = useState(false);
  /** The currency last asked about: an answer for an earlier one is dropped. */
  const asked = useRef<string | null>(null);

  const goldPrice = Number(gold) || 0;
  const silverPrice = Number(silver) || 0;
  const pricesMissing = !lookingUp && !(goldPrice > 0 && silverPrice > 0);
  // Rupees and taka are reckoned by the tola weights (nisabGrams).
  const goldNisab = nisabGrams(currency).gold * goldPrice;
  const silverNisab = nisabGrams(currency).silver * silverPrice;
  const freshness = metalsFreshness({
    gold: settings.goldPricePerGram,
    silver: settings.silverPricePerGram,
    metalsUpdatedAt: settings.metalsUpdatedAt,
  });
  const pricesDirty =
    goldPrice !== settings.goldPricePerGram || silverPrice !== settings.silverPricePerGram;
  // In English, How it works; the other languages have the sources page.
  const methodHref = locale === "en" ? "/method" : localePath(locale, "/sources");

  async function suggestPrices(code: string) {
    asked.current = code;
    setLookingUp(true);
    setPriceHint(null);
    const res = await fetch(`/api/metals?currency=${encodeURIComponent(code)}`).catch(
      () => null,
    );
    const data = (await res?.json().catch(() => ({}))) ?? {};
    if (asked.current !== code) return;
    setLookingUp(false);
    if (!res?.ok) {
      setPriceHint({ error: data.error ? inAccountLanguage(data.error) : s.prices.couldNotSuggest });
      setTypePrices(true);
      return;
    }
    setGold(String(data.goldPricePerGram));
    setSilver(String(data.silverPricePerGram));
    setPriceHint({ source: String(data.source ?? ""), asOf: data.asOf ?? new Date().toISOString() });
  }

  /**
   * A price is per gram in one currency, so another one needs its own:
   * today's, or those saved when the currency they are in is chosen again.
   */
  function changeCurrency(code: string) {
    setCurrency(code);
    if (code === settings.currency) {
      asked.current = null;
      setLookingUp(false);
      setPriceHint(null);
      setGold(String(settings.goldPricePerGram));
      setSilver(String(settings.silverPricePerGram));
    } else {
      setGold("");
      setSilver("");
      void suggestPrices(code);
    }
  }

  async function saveSettings(payload: Record<string, unknown>, from = part) {
    setError(null);
    setSaved(null);
    setBusy(true);
    const res = await sendJson("/api/settings", "PUT", payload, s.couldNotSave);
    setBusy(false);
    if (res.ok) {
      setSaved(from);
      router.refresh();
    } else {
      setError({ part: from, text: res.error });
    }
  }

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // Each part has its own Save button; all of the form is sent, as one.
    const from = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("data-part") ?? part;
    setPart(from);
    const form = new FormData(e.currentTarget);
    await saveSettings({
      currency: form.get("currency"),
      nisabStandard: form.get("nisabStandard"),
      calendarBasis: form.get("calendarBasis"),
      goldPricePerGram: gold,
      silverPricePerGram: silver,
      hawlStartDate: form.get("hawlStartDate") || null,
      madhhab: form.get("madhhab"),
      hijriCalendar: form.get("hijriCalendar"),
      setupComplete: settings.setupComplete,
      trustedAckAt: settings.trustedAckAt,
    }, from);
  }

  async function confirmMetals() {
    await saveSettings({
      currency: settings.currency,
      nisabStandard: settings.nisabStandard,
      calendarBasis: settings.calendarBasis,
      goldPricePerGram: gold,
      silverPricePerGram: silver,
      hawlStartDate: settings.hawlStartDate,
      madhhab: settings.madhhab,
      setupComplete: settings.setupComplete,
      trustedAckAt: settings.trustedAckAt,
      touchMetals: true,
    }, "metal-prices");
  }

  /** The Save button at the end of one part, with that part's result beside it. */
  const saveRow = (id: string, label: string) => (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3 pt-1">
      <button type="submit" data-part={id} disabled={busy || lookingUp} className="btn-primary">
        {busy && part === id ? t.common.saving : label}
      </button>
      {saved === id ? (
        <span className="inline-flex items-center gap-1.5 text-label font-semibold text-ink">
          <IconTick className="h-5 w-5 text-gain" />
          {s.saved}
        </span>
      ) : null}
      {error?.part === id ? (
        <span className="text-base text-danger" role="alert">
          {error.text}
        </span>
      ) : null}
    </div>
  );
  const money = (n: number) => plainMoney(n, settings.currency, intl);
  /** The minimum at the prices in the boxes, in the money chosen above. */
  const minimum = (n: number) => (
    <span className="font-semibold text-ink nums">{n > 0 ? plainMoney(n, currency, intl) : "—"}</span>
  );
  const standard = settings.nisabStandard === "gold" ? "gold" : "silver";
  const jewellery = madhhab === "general" || madhhab === "hanafi" ? madhhab : "others";

  return (
    <form onSubmit={save} className="card mt-6 divide-y divide-mist overflow-hidden">
      <SettingsGroup
        id="zakat-day"
        icon={<IconYear />}
        title={t.home.dayTitle}
        now={
          settings.hawlStartDate
            ? fmt(s.day.began, { date: readableDay(settings.hawlStartDate, dates) })
            : s.day.notSet
        }
        open={!settings.hawlStartDate}
      >
        <p className="text-base text-sage">{s.day.intro}</p>
        <div className="sm:max-w-xs">
          <label className="label mb-1.5" htmlFor="hawlStartDate">
            {s.day.label}
          </label>
          <input
            id="hawlStartDate"
            name="hawlStartDate"
            type="date"
            className="field"
            defaultValue={settings.hawlStartDate ?? ""}
          />
        </div>
        <div className="sm:max-w-sm">
          <label className="label mb-1.5" htmlFor="hijriCalendar">
            {s.day.calendar}
          </label>
          <select
            id="hijriCalendar"
            name="hijriCalendar"
            className="field"
            defaultValue={settings.hijriCalendar}
          >
            <option value="tabular">{s.day.calendars.tabular}</option>
            <option value="umalqura">{s.day.calendars.umalqura}</option>
          </select>
          <p className="mt-1.5 text-sm text-sage">{s.day.calendarHelp}</p>
        </div>
        {saveRow("zakat-day", s.day.save)}
      </SettingsGroup>

      <SettingsGroup
        id="metal-prices"
        icon={<IconGoldBar />}
        title={s.prices.title}
        now={fmt(s.prices.now, {
          gold: money(settings.goldPricePerGram),
          silver: money(settings.silverPricePerGram),
        })}
        open={freshness.stale || typePrices}
      >
        <div className="space-y-1.5">
          <p className="text-base text-sage">{s.prices.intro}</p>
          <p className="text-sm text-sage">
            {settings.metalsUpdatedAt
              ? fmt(s.prices.lastSaved, {
                  date: readableDay(settings.metalsUpdatedAt, dates),
                  days: new Intl.NumberFormat(intl).format(METALS_STALE_DAYS),
                })
              : s.prices.notSaved}
            {freshness.stale && freshness.reason === "aged" && freshness.ageDays != null
              ? ` ${plural(s.prices.old, freshness.ageDays, intl)}`
              : null}
            {freshness.stale && freshness.reason === "defaults" ? ` ${s.prices.starting}` : null}
          </p>
        </div>
        <div className="space-y-2">
          <button
            type="button"
            className="btn-ghost"
            onClick={() => void suggestPrices(currency)}
            disabled={lookingUp || currency.length !== 3}
          >
            {lookingUp ? s.prices.lookingUp : fmt(s.prices.getToday, { currency })}
          </button>
          {priceHint ? (
            <p
              className={"text-sm " + ("error" in priceHint ? "text-danger" : "text-sage")}
              role={"error" in priceHint ? "alert" : undefined}
            >
              {"error" in priceHint
                ? priceHint.error
                : withParts(s.prices.suggested, {
                    source: <bdi dir="ltr">{priceHint.source}</bdi>,
                    date: new Date(priceHint.asOf).toLocaleString(dates, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    }),
                  })}
            </p>
          ) : null}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label mb-1.5" htmlFor="goldPricePerGram">
              {fmt(t.begin.goldGram, { currency })}
            </label>
            <NumberBox id="goldPricePerGram" value={gold} onChange={setGold} />
            <p className="mt-1.5 text-sm text-sage">
              {withParts(s.prices.byGold, { amount: minimum(goldNisab) })}
            </p>
          </div>
          <div>
            <label className="label mb-1.5" htmlFor="silverPricePerGram">
              {fmt(t.begin.silverGram, { currency })}
            </label>
            <NumberBox id="silverPricePerGram" value={silver} onChange={setSilver} />
            <p className="mt-1.5 text-sm text-sage">
              {withParts(s.prices.bySilver, { amount: minimum(silverNisab) })}
            </p>
          </div>
        </div>
        {!pricesDirty &&
        freshness.stale &&
        freshness.reason !== "defaults" ? (
          <button
            type="button"
            className={"text-label " + QUIET_LINK}
            disabled={busy}
            onClick={() => void confirmMetals()}
          >
            {s.prices.stillRight}
          </button>
        ) : null}
        {saveRow("metal-prices", s.prices.save)}
      </SettingsGroup>

      <SettingsGroup
        id="how-counted"
        icon={<IconBalance />}
        title={s.counted.title}
        now={fmt(s.counted.now[standard], {
          currency: settings.currency,
          madhhab: s.counted.madhhabs[parseMadhhab(settings.madhhab)],
        })}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label mb-1.5" htmlFor="currency">
              {s.counted.money}
            </label>
            <select
              id="currency"
              name="currency"
              className="field"
              value={currency}
              onChange={(e) => changeCurrency(e.target.value)}
            >
              <CurrencyOptions value={currency} locale={locale} />
            </select>
            <p className="mt-1.5 text-sm text-sage">{s.counted.notConverted}</p>
            {/* The prices are in their own part of the page: said here what became of them. */}
            {currency !== settings.currency ? (
              <p className="mt-1.5 text-sm text-ink" role="status">
                {lookingUp ? (
                  s.prices.lookingUp
                ) : pricesMissing ? (
                  <>
                    {s.prices.couldNotSuggest}{" "}
                    <a href="#metal-prices" className={QUIET_LINK}>
                      {s.prices.title}
                    </a>
                  </>
                ) : (
                  fmt(t.begin.todaysPrices, {
                    gold: plainMoney(goldPrice, currency, intl),
                    silver: plainMoney(silverPrice, currency, intl),
                  })
                )}
              </p>
            ) : null}
          </div>
          <div>
            <label className="label mb-1.5" htmlFor="nisabStandard">
              {s.counted.nisabBy}
            </label>
            <select
              id="nisabStandard"
              name="nisabStandard"
              className="field"
              defaultValue={settings.nisabStandard}
            >
              <option value="silver">
                {fmt(s.counted.nisab.silver, { weight: nisabWeight(t, "silver", currency, intl) })}
              </option>
              <option value="gold">
                {fmt(s.counted.nisab.gold, { weight: nisabWeight(t, "gold", currency, intl) })}
              </option>
            </select>
            <p className="mt-1.5 text-sm text-sage">{s.counted.nisabHelp}</p>
          </div>
        </div>

        <div>
          <label className="label mb-1.5" htmlFor="calendarBasis">
            {s.counted.yearBy}
          </label>
          <select
            id="calendarBasis"
            name="calendarBasis"
            className="field"
            defaultValue={settings.calendarBasis}
          >
            <option value="lunar">
              {fmt(s.counted.year.lunar, { rate: formatPercent(zakatRate("lunar"), 1, intl) })}
            </option>
            <option value="solar">
              {fmt(s.counted.year.solar, { rate: formatPercent(zakatRate("solar"), 3, intl) })}
            </option>
          </select>
          <p className="mt-1.5 text-sm text-sage">{s.counted.yearHelp}</p>
        </div>

        <div>
          <label className="label mb-1.5" htmlFor="madhhab">
            {s.counted.madhhab}
          </label>
          <select
            id="madhhab"
            name="madhhab"
            className="field"
            value={madhhab}
            onChange={(e) => setMadhhab(parseMadhhab(e.target.value))}
          >
            {MADHHABS.map((m) => (
              <option key={m} value={m}>
                {s.counted.madhhabs[m]}
              </option>
            ))}
          </select>
          <p className="mt-1.5 text-sm text-sage">{s.counted.jewellery[jewellery]}</p>
          <p className="mt-1.5 text-sm text-sage">
            {s.counted.notShares}{" "}
            <Link
              href={methodHref}
              className="text-pine underline decoration-pine/40 decoration-1 underline-offset-[0.2em] hover:decoration-pine"
            >
              {t.zakat.methodLink}
            </Link>
          </p>
        </div>
        {saveRow("how-counted", s.counted.save)}
      </SettingsGroup>
    </form>
  );
}
