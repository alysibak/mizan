import Link from "next/link";
import { createElement } from "react";
import type { GivingRecord } from "@/db/schema";
import { parseGivingType, type GivingType } from "@/lib/giving";
import { sumCents } from "@/lib/money";
import type { AppMessages } from "@/i18n/app/en";
import { Money } from "@/components/home/Money";
import { IconBank, IconBowl, IconGiving, IconOpenHand } from "@/components/icons";

/** Each kind of gift's pictogram: a hand giving for zakat, a bowl for Zakat al-Fitr (given as food), the bank for interest given away. */
const KIND_ICON: Record<GivingType, (p: { className?: string }) => React.ReactNode> = {
  zakat: IconOpenHand,
  fitr: IconBowl,
  purification: IconBank,
  sadaqah: IconGiving,
};

function GiftIcon({ type }: { type: string }) {
  return createElement(KIND_ICON[parseGivingType(type) ?? "sadaqah"], { className: "h-6 w-6 shrink-0 text-sage" });
}

/** "December 2026": the month a gift's day falls in, in the account's language. */
function monthOf(day: string, dates: string): string {
  return new Date(`${day.slice(0, 7)}-15T12:00:00Z`).toLocaleDateString(dates, { month: "long", year: "numeric", timeZone: "UTC" });
}

/** "Fri 20 Dec": a gift's day, under its month. */
function dayOf(day: string, dates: string): string {
  return new Date(`${day.slice(0, 10)}T12:00:00Z`).toLocaleDateString(dates, {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

/**
 * Everything noted, newest first, a month at a time. Each gift is a line
 * that opens it, to change or remove. A gift that is not zakat says what it
 * was in words on the line, not in colour.
 */
export default function GiftList({
  gifts,
  currency,
  t,
  intl,
  dates,
  highlight = null,
}: {
  gifts: GivingRecord[];
  currency: string;
  t: AppMessages;
  intl: string;
  dates: string;
  highlight?: string | null;
}) {
  const g = t.give;
  const typeName = (value: string) => g.types[parseGivingType(value) ?? "sadaqah"];
  const groupName = (key: string | null) => (key && Object.hasOwn(g.groups, key) ? g.groups[key as keyof typeof g.groups] : null);
  const cents = gifts.some((r) => Math.abs(r.amount - Math.round(r.amount)) >= 0.005) ? "always" : "auto";

  const months: { key: string; gifts: GivingRecord[] }[] = [];
  for (const gift of gifts) {
    const key = gift.date.slice(0, 7);
    const last = months[months.length - 1];
    if (last?.key === key) last.gifts.push(gift);
    else months.push({ key, gifts: [gift] });
  }

  return (
    <div className="space-y-8">
      {months.map((m) => (
        <section key={m.key} aria-labelledby={`month-${m.key}`}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 px-4 sm:px-5">
            <h3 id={`month-${m.key}`} className="text-label font-semibold text-sage">
              {monthOf(m.key, dates)}
            </h3>
            {/* A month's whole, once there is more than one gift to add up. */}
            {m.gifts.length > 1 ? (
              <Money
                amount={sumCents(m.gifts.map((x) => x.amount))}
                currency={currency}
                locale={intl}
                cents={cents}
                className="ms-auto whitespace-nowrap font-serif text-lg font-medium text-ink"
              />
            ) : null}
          </div>
          <ul className="card mt-2 overflow-hidden">
            {m.gifts.map((r) => {
              // Who it went to, if noted, names the line; otherwise its kind does.
              // Zakat is what most lines are, so only the other kinds are said
              // under a name.
              const title = r.recipient || typeName(r.type);
              const kind = r.recipient && r.type !== "zakat" ? typeName(r.type) : null;
              const detail = [dayOf(r.date, dates), kind, groupName(r.asnaf), r.note].filter((x): x is string => Boolean(x));
              return (
                <li key={r.id} id={`gift-${r.id}`} className="scroll-mt-24 border-b border-mist last:border-b-0">
                  <Link
                    href={`/giving/${r.id}`}
                    className={"row flex flex-wrap gap-y-1 px-4 sm:px-5" + (r.id === highlight ? " bg-pine/[0.06]" : "")}
                  >
                    <span className="flex min-w-0 grow basis-[8rem] items-center gap-4">
                      <GiftIcon type={r.type} />
                      <span className="min-w-0">
                        <span className="row-title break-words">
                          <bdi>{title}</bdi>
                        </span>
                        <span className="row-detail whitespace-normal">
                          {detail.map((d, i) => (
                            <span key={i}>
                              {i ? " · " : null}
                              <bdi>{d}</bdi>
                            </span>
                          ))}
                        </span>
                      </span>
                    </span>
                    <Money
                      amount={r.amount}
                      currency={currency}
                      locale={intl}
                      cents={cents}
                      className="row-figure ms-auto block whitespace-nowrap"
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
