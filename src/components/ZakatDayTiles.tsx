/** One choice of zakat day: its name, and a line under it (the date, or when it next comes). */
export interface ZakatDayTile {
  key: string;
  label: string;
  detail: string;
  on: boolean;
  onPick: () => void;
}

/**
 * The zakat day as tiles, two to a row (one, when the text is too large for
 * two): today or 1 Ramadan, and a day kept before. The guide's answer and account setup both ask with these, so
 * the choice looks the same in both.
 */
export default function ZakatDayTiles({ label, days }: { label: string; days: ZakatDayTile[] }) {
  return (
    <div className="fit-grid gap-y-2.5 [--fit-gap:0.625rem] sm:[--fit-cols:2]" role="group" aria-label={label}>
      {days.map((d) => (
        <button
          key={d.key}
          type="button"
          aria-pressed={d.on}
          onClick={d.onPick}
          className={"tile min-h-[72px] justify-center gap-0.5 py-3 pe-9 " + (d.on ? "tile-on" : "")}
        >
          <span className="text-base font-semibold leading-snug">{d.label}</span>
          <span className="text-sm font-normal leading-snug text-sage nums">{d.detail}</span>
        </button>
      ))}
    </div>
  );
}
