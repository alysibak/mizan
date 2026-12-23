import Link from "next/link";
import type { ComponentType } from "react";
import {
  IconArrow,
  IconBook,
  IconBowl,
  IconBrokenChain,
  IconHeart,
  IconHome,
  IconOpenHand,
  IconReceipt,
  IconTick,
  IconTraveller,
} from "@/components/icons";
import { formatMoney } from "@/lib/money";
import type { NeedProgress, NeedState } from "@/lib/neighbours";
import type { NeedView } from "@/lib/neighbours-store";

const KIND_ICONS: Record<string, ComponentType<{ className?: string }>> = {
  rent: IconHome,
  food: IconBowl,
  medical: IconHeart,
  bills: IconReceipt,
  debt: IconBrokenChain,
  school: IconBook,
  travel: IconTraveller,
  other: IconOpenHand,
};

/** The need's kind as a monoline picture, on the page, never on a disc. */
export function NeedIcon({ kind, size = "md" }: { kind: string; size?: "md" | "lg" }) {
  const Icon = KIND_ICONS[kind] ?? IconOpenHand;
  return <Icon className={"shrink-0 text-sage " + (size === "lg" ? "h-8 w-8" : "h-6 w-6")} />;
}

/** Zakat may go here, or general charity only: the partner's scholar decided. A line, not a badge. */
export function ZakatBadge({ zakat }: { zakat: boolean }) {
  return zakat ? (
    <span className="inline-flex items-center gap-1.5 text-label font-semibold text-brassDeep">
      <IconTick className="h-4 w-4 shrink-0" />
      Zakat can go here
    </span>
  ) : (
    <span className="text-label font-semibold text-sage">Charity only, not zakat</span>
  );
}

/** What arrived, solid; what is promised, lighter; the rest, the track. */
export function NeedBar({ progress, label }: { progress: NeedProgress; label: string }) {
  return (
    <div role="img" aria-label={label} className="bar">
      <div className="absolute inset-y-0 start-0 rounded-[5px] bg-pine/35" style={{ width: `${progress.promisedShare * 100}%` }} />
      <div className="absolute inset-y-0 start-0 rounded-[5px] bg-pine" style={{ width: `${progress.share * 100}%` }} />
    </div>
  );
}

export function progressWords(progress: NeedProgress, amount: number, currency: string): string {
  const money = (n: number) => formatMoney(n, currency);
  const parts = [`${money(progress.received)} of ${money(amount)} has arrived`];
  if (progress.pledged > 0) parts.push(`${money(progress.pledged)} more is promised`);
  return parts.join(", ") + ".";
}

export function stateWords(state: NeedState, daysLeft: number | null): string | null {
  switch (state) {
    case "covered":
      return "Fully promised. The money is on its way.";
    case "met":
      return "Met. Thank you to everyone who gave.";
    case "ended":
      return "Its time ran out.";
    case "closed":
      return "Closed.";
    case "paused":
      return "Off the list while the mosque checks it.";
    case "open":
      return daysLeft === null ? null : daysLeft === 1 ? "1 day left" : `${daysLeft} days left`;
    default:
      return null;
  }
}

/**
 * One need, as a line of the register: its picture, what it is and who
 * checked it, how far it has got, and whether zakat can go to it.
 */
export function NeedCard({ view }: { view: NeedView }) {
  const { need, partner, progress, state, daysLeft } = view;
  const words = stateWords(state, daysLeft);
  return (
    <li className="border-b border-mist">
      <Link href={`/neighbours/${need.id}`} className="group flex items-start gap-4 py-5">
        <NeedIcon kind={need.kind} />
        <div className="min-w-0 flex-1 space-y-2.5">
          <div>
            <p className="text-base font-semibold leading-snug text-ink group-hover:text-pine">{need.title}</p>
            <p className="mt-0.5 text-sm text-sage">
              Checked by {partner.name} · {partner.city}
            </p>
          </div>
          <NeedBar progress={progress} label={progressWords(progress, need.amount, partner.currency)} />
          <p className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm">
            <span className="font-semibold text-ink nums">
              {formatMoney(progress.received, partner.currency)} of {formatMoney(need.amount, partner.currency)}
            </span>
            {words ? <span className="text-sage">{words}</span> : null}
          </p>
          <p>
            <ZakatBadge zakat={need.zakat} />
          </p>
        </div>
        <IconArrow className="mt-0.5 h-5 w-5 shrink-0 text-pine transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
      </Link>
    </li>
  );
}

/** Shown on every page of the example: nothing here is real. A note on the brass rule. */
export function ExampleBanner() {
  return (
    <p role="note" className="border-s-2 border-brass ps-4 text-base leading-relaxed text-ink">
      <strong className="font-semibold">An example.</strong> The mosque and every need here are made up, to show how
      Mizan Neighbours works. Nothing here is real, and no money should be sent.
    </p>
  );
}
