import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { assets, liabilities } from "@/db/schema";
import { getCurrentUser, getUserSettings } from "@/lib/session";
import { accountText } from "@/lib/account-locale";
import { parseMadhhab } from "@/lib/madhhab";
import { daysSince } from "@/lib/updated";
import { figureDaysFrom, trendWindow } from "@/lib/figure-days";
import { holdingHistory, holdingOf, type HoldingEntry } from "@/lib/trend";
import { readableDay } from "@/lib/dates";
import { fmt } from "@/i18n/config";
import { categoryWords } from "@/i18n/app/formats";
import BackLink from "@/components/BackLink";
import RemoveButton from "@/components/RemoveButton";
import { Money } from "@/components/home/Money";
import { plainMoney } from "@/components/plain-money";
import { updatedNote } from "@/components/own/Register";
import { EditAsset, EditDebt } from "@/components/own/EditHolding";
import type { Metadata } from "next";
import { accountTitle } from "@/i18n/app/page-title";

/** Named by the line itself: "Savings account · What I own". */
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return {};
  const [asset] = await db
    .select({ label: assets.label })
    .from(assets)
    .where(and(eq(assets.id, id), eq(assets.userId, user.id)))
    .limit(1);
  const [debt] = asset
    ? []
    : await db
        .select({ label: liabilities.label })
        .from(liabilities)
        .where(and(eq(liabilities.id, id), eq(liabilities.userId, user.id)))
        .limit(1);
  const label = (asset ?? debt)?.label;
  return accountTitle((t) => (label ? `${label} · ${t.nav.assets}` : t.nav.assets));
}

/**
 * One line of What I own on its own page: a holding or a debt, to change or
 * remove. Its own address means the phone's back gesture, a refresh and a
 * shared tab all land on it, and the page that opens is read out by name.
 */
export default async function HoldingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = (await getCurrentUser())!;
  const settings = await getUserSettings(user.id);
  const { t, intl, dates } = await accountText(settings.locale);
  const a = t.assets;
  const madhhab = parseMadhhab(settings.madhhab);

  const [asset] = await db
    .select()
    .from(assets)
    .where(and(eq(assets.id, id), eq(assets.userId, user.id)))
    .limit(1);
  const [debt] = asset
    ? []
    : await db
        .select()
        .from(liabilities)
        .where(and(eq(liabilities.id, id), eq(liabilities.userId, user.id)))
        .limit(1);
  if (!asset && !debt) notFound();

  const line = (asset ?? debt)!;

  // A holding across the year, from the days kept: shown once it has changed in it.
  const year = trendWindow(settings);
  let history: HoldingEntry[] = [];
  if (asset) {
    const [all, kept] = await Promise.all([
      db.select().from(assets).where(eq(assets.userId, user.id)),
      figureDaysFrom(user.id, year.from),
    ]);
    history = holdingHistory(kept, all.map(holdingOf), asset.id, {
      start: year.from,
      today: year.today,
      currency: settings.currency,
    });
  }
  const updated = updatedNote(daysSince(line.updatedAt, settings.timezone), t, intl);
  const kind = asset ? categoryWords(t, asset.category, madhhab).label : t.home.own.debts;

  return (
    <div>
      <BackLink href="/assets">{a.title}</BackLink>
      <h1 className="mt-3 break-words font-serif text-h1 text-ink md:text-h1-lg">
        <bdi>{line.label}</bdi>
      </h1>
      <p className="mt-1 text-label text-sage">
        {kind}
        {updated ? ` · ${updated}` : null}
      </p>

      <div className="mt-6">
        {asset ? (
          <EditAsset
            asset={asset}
            currency={settings.currency}
            madhhab={madhhab}
            prices={{ goldPricePerGram: settings.goldPricePerGram, silverPricePerGram: settings.silverPricePerGram }}
          />
        ) : (
          <EditDebt debt={debt!} />
        )}
      </div>

      {history.length > 1 ? (
        <section aria-labelledby="holding-year" className="mt-12">
          <h2 id="holding-year" className="text-label font-semibold text-sage">
            {t.year.window.label[year.hawl ? "hawl" : "gregorian"]}
          </h2>
          {/* Newest first, as the year's list on What I own. */}
          <ol className="mt-3 border-t border-mist">
            {[...history].reverse().map((e) => (
              <li key={e.day} className="flex flex-wrap items-baseline justify-between gap-x-4 border-b border-mist py-3">
                <span className="text-base text-sage">
                  {e.day === year.today ? a.trend.today : readableDay(e.day, dates)}
                  {e.kind && e.kind !== "changed" ? (
                    <>
                      {" "}
                      <span className="inline-block">· {a.trend[e.kind]}</span>
                    </>
                  ) : null}
                </span>
                <span className="ms-auto flex flex-wrap items-baseline justify-end gap-x-3">
                  {e.by !== null ? (
                    <span className="whitespace-nowrap text-sm text-sage nums">
                      {plainMoney(e.by, settings.currency, intl, { signed: true })}
                    </span>
                  ) : null}
                  <Money
                    amount={e.amount}
                    currency={settings.currency}
                    locale={intl}
                    className="whitespace-nowrap font-serif text-lg font-medium text-ink"
                  />
                </span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <div className="mt-12 border-t border-mist pt-6">
        <RemoveButton
          url={asset ? `/api/assets/${id}` : `/api/liabilities/${id}`}
          question={fmt(asset ? a.removeAsset : a.removeDebt, { label: line.label })}
          label={fmt(a.remove, { label: line.label })}
          failed={fmt(a.couldNotRemove, { label: line.label })}
          then="/assets?done=removed"
        />
      </div>
    </div>
  );
}
