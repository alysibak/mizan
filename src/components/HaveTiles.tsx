import Link from "next/link";
import { IconCheckCircle } from "@/components/icons";
import { HAVE_KINDS, haveKind, type HaveKind, type HaveNames } from "@/lib/have-kinds";

/**
 * One tile on "What do you have?": a picture and a name, pressed or not. The
 * guide, account setup and What I own all use it, so the question looks the
 * same wherever it is asked.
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
      <button
        type="button"
        aria-pressed={on}
        onClick={onClick}
        className={
          "relative flex h-full min-h-[92px] w-full flex-col items-center justify-center gap-2 border-2 px-2 py-3 text-center transition " +
          (on ? "border-pine bg-pine/10" : "border-mist bg-surface hover:border-sage")
        }
      >
        <Icon className={"h-8 w-8 " + (on ? "text-pine" : "text-sage")} />
        <span className="text-sm font-medium leading-snug text-ink">{label}</span>
        {on ? (
          <span className="absolute end-1.5 top-1.5 text-pine" aria-hidden>
            <IconCheckCircle className="h-5 w-5" />
          </span>
        ) : null}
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
    <ul className={"grid grid-cols-2 gap-2 sm:grid-cols-3 " + className} aria-label={label}>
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
      className="flex min-h-[44px] items-center gap-3 border-s-2 border-brass py-1 ps-3 text-base font-medium text-pine hover:underline"
    >
      <Icon className="h-6 w-6 shrink-0 text-sage" />
      <span>
        {line} <span aria-hidden className="inline-block rtl:-scale-x-100">→</span>
      </span>
    </Link>
  );
}
