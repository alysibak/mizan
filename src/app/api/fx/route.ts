import { NextResponse } from "next/server";
import { ECB_CURRENCIES, crossRate, parseFrankfurter } from "@/lib/price-sources";
import { PRICE_TTL_SECONDS, currencyApiTable, getJson } from "@/lib/price-fetch";

const CODE = /^[A-Z]{3}$/;

// Shared caches may keep a rate as long as the upstream answers are kept.
const CACHE = `public, max-age=600, s-maxage=${PRICE_TTL_SECONDS}, stale-while-revalidate=86400`;

/**
 * Optional exchange-rate suggestion for money kept in another currency, in
 * the ledger or the public calculator. Public, like the metal prices: it
 * carries no user data. The rate the person keeps is the source of truth;
 * this only pre-fills it and may be offline.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const from = (params.get("from") ?? "").trim().toUpperCase();
  const to = (params.get("to") ?? "").trim().toUpperCase();
  if (!CODE.test(from) || !CODE.test(to)) {
    return NextResponse.json({ error: "Use three-letter currency codes" }, { status: 400 });
  }
  if (from === to) return NextResponse.json({ from, to, rate: 1 });

  const unavailable = NextResponse.json(
    { error: "No free rate source answered. Enter the rate by hand." },
    { status: 503 },
  );

  if (ECB_CURRENCIES.has(from) && ECB_CURRENCIES.has(to)) {
    const data = (await getJson(`https://api.frankfurter.app/latest?from=${from}&to=${to}`)) as {
      date?: string;
    } | null;
    const rate = parseFrankfurter(data, to);
    if (rate) {
      return NextResponse.json(
        { from, to, rate, asOf: data?.date ?? null, source: "frankfurter.app" },
        { headers: { "Cache-Control": CACHE } },
      );
    }
  }

  const table = (await currencyApiTable()) as { date?: string } | null;
  const rate = crossRate(table, from, to);
  if (rate) {
    return NextResponse.json(
      { from, to, rate, asOf: table?.date ?? null, source: "currency-api" },
      { headers: { "Cache-Control": CACHE } },
    );
  }
  return unavailable;
}
