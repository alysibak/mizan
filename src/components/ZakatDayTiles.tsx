/** One choice of zakat day: its name, and a line under it (the date, or when it next comes). */
export interface ZakatDayTile {
  key: string;
  label: string;
  detail: string;
  on: boolean;
  onPick: () => void;
}

/**
 * The zakat day as big tiles, two to a row: today or 1 Ramadan, and a day
 * kept before. The guide's answer and account setup both ask with these, so
 * the choice looks the same in both.
 */
export default function ZakatDayTiles({ label, days }: { label: string; days: ZakatDayTile[] }) {
  return (
    <div className="grid grid-cols-2 gap-2" role="group" aria-label={label}>
      {days.map((d) => (
        <button
          key={d.key}
          type="button"
          aria-pressed={d.on}
          onClick={d.onPick}
          className={
            "flex min-h-[3.75rem] flex-col items-center justify-center border-2 px-2 py-2 text-center transition " +
            (d.on ? "border-pine bg-pine/10" : "border-mist bg-paper hover:border-sage")
          }
        >
          <span className={"text-base font-medium leading-snug " + (d.on ? "text-pine" : "text-ink")}>{d.label}</span>
          <span className="text-sm leading-snug text-sage nums">{d.detail}</span>
        </button>
      ))}
    </div>
  );
}
