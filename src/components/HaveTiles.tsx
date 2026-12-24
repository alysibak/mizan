import Link from "next/link";
import { IconArrow } from "@/components/icons";
import { HAVE_KINDS, haveKind, type HaveKind, type HaveNames } from "@/lib/have-kinds";

/**
 * One tile on "What do you have?": a picture and a name, pressed or not (a
 * pine edge and a check). The guide, account setup and What I own all use
 * it, so the question looks the same wherever it is asked.
 */
export function HaveTile({
  on,
  label,
  Icon,
  onClick,
}: {
  on: boolean;
  label: string;
  Icon: (p: { className?: string }) => React.ReactNode;
  onClick: () => void;
}) {
  return (
    <li>
      <button type="button" aria-pressed={on} onClick={onClick} className={"tile h-full w-full pe-9 " + (on ? "tile-on" : "")}>
        <Icon className="h-8 w-8" />
        <span className="text-label leading-snug">{label}</span>
      </button>
    </li>
  );
}

/** Every kind, in the one order; `isOn` says which are pressed. */
export function HaveTiles({
  names,
  isOn,
  onPick,
  label,
  className = "",
}: {
  names: HaveNames;
  isOn: (kind: HaveKind) => boolean;
  onPick: (kind: HaveKind) => void;
  /** Names the list for screen readers, where no heading or legend does. */
  label?: string;
  className?: string;
}) {
  return (
    <ul className={"fit-grid gap-y-2.5 [--fit-gap:0.625rem] [--fit-min:8.5rem] " + className} aria-label={label}>
      {HAVE_KINDS.map(({ value, Icon }) => (
        <HaveTile key={value} on={isOn(value)} label={names[value]} Icon={Icon} onClick={() => onPick(value)} />
      ))}
    </ul>
  );
}

/**
 * For a kind the account keeps no line for, or works out better on its own
 * page: where to go instead, in the words the guide's answer uses.
 */
export function HaveElsewhere({ kind, line, href }: { kind: HaveKind; line: string; href: string }) {
  const { Icon } = haveKind(kind);
  return (
    <Link
      href={href}
      className="group flex min-h-[48px] items-center gap-3 py-1.5 text-base font-medium text-pine"
    >
      <Icon className="h-6 w-6 shrink-0 text-sage" />
      <span className="min-w-0 flex-1 group-hover:underline">{line}</span>
      <IconArrow className="h-5 w-5 shrink-0" />
    </Link>
  );
}
