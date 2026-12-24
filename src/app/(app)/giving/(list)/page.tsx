import Link from "next/link";
import { redirect } from "next/navigation";
import { neighboursMode } from "@/lib/neighbours-store";
import { getCurrentUser } from "@/lib/session";
import { loadReckoning } from "@/lib/reckoning";
import { dateInWindow } from "@/lib/giving-window";
import { sumCents } from "@/lib/money";
import { accountText } from "@/lib/account-locale";
import { fmt, localePath } from "@/i18n/config";
import BottomBar from "@/components/BottomBar";
import DoneLine from "@/components/DoneLine";
import { Money } from "@/components/home/Money";
import GiftList from "@/components/give/GiftList";
import ToGive from "@/components/give/ToGive";
import { accountTitle } from "@/i18n/app/page-title";
import { plainMoney } from "@/components/plain-money";

type Params = { type?: string; amount?: string; asnaf?: string; cleared?: string; done?: string; id?: string };

export async function generateMetadata() {
  return accountTitle((t) => t.give.title);
}

/**
 * Give: what is left of this year's zakat, as a figure with its bar, then
 * every gift noted, a month at a time. "Note a gift" is the one action; each
 * gift opens its own page to change or remove it.
 */
export default async function GivingPage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  // Noting a gift has its own page. Links that ask for a kind or an amount
  // (Home's "I gave …", the Zakat al-Fitr calculator) open it, filled in.
  if (params.type || params.amount || params.asnaf) {
    const q = new URLSearchParams();
    for (const key of ["type", "amount", "asnaf"] as const) {
      const value = params[key];
      if (value) q.set(key, value);
    }
    redirect(`/giving/new?${q}`);
  }

  const user = (await getCurrentUser())!;
  const { settings, giving: rows, result, window, zakatPaid, outstanding, phase, frozenThisCycle } = await loadReckoning(user.id);
  const { locale, t, intl, dates } = await accountText(settings.locale);
  const g = t.give;
  const c = settings.currency;
  const zakatDue = result.zakatDue;

  // What just happened, carried in the address by the page that did it. A
  // zakat gift that took what was left of the year to nothing says so.
  const gift = params.id ? rows.find((r) => r.id === params.id) : undefined;
  const covered =
    phase === "payable" &&
    zakatDue > 0 &&
    outstanding <= 0 &&
    (params.cleared === "1" ||
      (params.done === "noted" &&
        gift?.type === "zakat" &&
        dateInWindow(gift.date, window) &&
        zakatPaid - gift.amount < zakatDue - 0.005));
  const done = covered
    ? g.covered
    : params.done === "noted" && gift
      ? fmt(g.done.noted, { amount: plainMoney(gift.amount, c, intl) })
      : params.done === "saved"
        ? g.done.saved
        : params.done === "removed"
          ? g.done.removed
          : null;

  // Every year together, by kind: shown once there is more than this year's
  // zakat, which the top already says.
  const totals = (["zakat", "fitr", "purification", "sadaqah"] as const)
    .map((type) => ({ type, amount: sumCents(rows.filter((r) => r.type === type).map((r) => r.amount)) }))
    .filter((x) => x.amount > 0);
  const zakatAll = totals.find((x) => x.type === "zakat")?.amount ?? 0;
  const showTotals = totals.some((x) => x.type !== "zakat") || zakatAll > zakatPaid + 0.005;
  const cents = totals.some((x) => Math.abs(x.amount - Math.round(x.amount)) >= 0.005) ? "always" : "auto";

  const note = (className: string) => (
    <Link href="/giving/new" className={"btn-primary " + className}>
      {t.home.hero.note}
    </Link>
  );
  const quiet = "inline-flex min-h-[44px] items-center text-sm font-semibold text-pine hover:text-ink";

  return (
    <div>
      {done ? <DoneLine text={done} /> : null}
      <ToGive
        phase={phase}
        zakatDue={zakatDue}
        zakatPaid={zakatPaid}
        outstanding={outstanding}
        window={window}
        canClose={phase === "payable" && !frozenThisCycle}
        currency={c}
        t={t}
        intl={intl}
        dates={dates}
      >
        {note("")}
      </ToGive>

      <section aria-labelledby="gifts-title" className="mt-12">
        <h2 id="gifts-title" className="font-serif text-h2 text-ink">
          {g.title}
        </h2>
        {rows.length === 0 ? (
          <p className="mt-2 max-w-prose text-base text-sage">{g.empty}</p>
        ) : (
          <div className="mt-5">
            <GiftList
              gifts={rows}
              currency={c}
              t={t}
              intl={intl}
              dates={dates}
              highlight={params.done === "noted" || params.done === "saved" ? (params.id ?? null) : null}
            />
          </div>
        )}
      </section>

      {showTotals ? (
        <section aria-labelledby="totals-title" className="mt-10">
          <h2 id="totals-title" className="px-4 text-label font-semibold text-sage sm:px-5">
            {g.totals}
          </h2>
          <dl className="mt-2 border-t border-mist">
            {totals.map((x) => (
              <div key={x.type} className="flex flex-wrap items-baseline justify-between gap-x-4 border-b border-mist px-4 py-3 sm:px-5">
                <dt className="text-base text-ink">{g.types[x.type]}</dt>
                <dd className="ms-auto">
                  <Money amount={x.amount} currency={c} locale={intl} cents={cents} className="row-figure whitespace-nowrap" />
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}

      <div className="mt-10 flex flex-wrap items-center gap-x-6 border-t border-mist pt-3">
        {rows.length > 0 ? (
          <a href="/api/export/giving" className={quiet} download>
            {g.download}
          </a>
        ) : null}
        <Link href={localePath(locale, "/zakat-al-fitr")} className={quiet}>
          {g.workOutFitr}
        </Link>
        {/* Neighbours reads in English only, so, like the Menu, only English pages link to it. */}
        {neighboursMode() === "on" && locale === "en" ? (
          <Link href="/neighbours?zakat=1" className={quiet}>
            Give to a family near you
          </Link>
        ) : null}
      </div>

      <BottomBar over="tabs">{note("w-full")}</BottomBar>
    </div>
  );
}
