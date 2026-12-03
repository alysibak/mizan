import type { ReactNode } from "react";

// Drawings of a phone's screen for each tap of "add to home screen", with
// the button to tap ringed in brass. No words inside, so one set serves every
// language; the step's text names the button.

export type PhoneKind = "iphone" | "android";

const RING = "fill-brass/25 stroke-brass";
// Dims the page under a sheet or a dialog, in either theme.
const DIM = { fill: "black", fillOpacity: 0.32 };

/** Mizan's own icon, drawn small. A thicker line keeps the scale visible at the smallest sizes. */
function AppIcon({ x, y, size, line = 16 }: { x: number; y: number; size: number; line?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size / 512})`}>
      <rect width="512" height="512" rx="112" fill="#0E2A22" />
      <path
        d="M256 150V356M196 380H316M150 196H362M186 196V236M326 196V236M132 236a54 54 0 0 0 108 0M272 236a54 54 0 0 0 108 0"
        fill="none"
        stroke="#F5F7F4"
        strokeWidth={line}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M256 168 280 196 256 224 232 196Z" fill="#A9874F" />
    </g>
  );
}

function Phone({
  kind,
  mirrored,
  className,
  children,
}: {
  kind: PhoneKind;
  mirrored: boolean;
  className: string;
  children: ReactNode;
}) {
  return (
    <svg
      viewBox="0 0 120 200"
      className={className + (mirrored ? " -scale-x-100" : "")}
      aria-hidden="true"
      focusable="false"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="5" y="2" width="110" height="196" rx="18" className="fill-paper stroke-ink" strokeWidth="2.5" />
      <rect x="11" y="9" width="98" height="182" rx="12" className="fill-surface" />
      {children}
      {kind === "iphone" ? (
        <rect x="47" y="12.5" width="26" height="7" rx="3.5" className="fill-ink" />
      ) : (
        <circle cx="60" cy="15.5" r="2.6" className="fill-ink" />
      )}
    </svg>
  );
}

/** A web page: a heading, lines of text and a box. */
function PageLines({ top }: { top: number }) {
  return (
    <g>
      <rect x="19" y={top} width="44" height="6" rx="3" className="fill-pine/70" />
      <rect x="19" y={top + 14} width="82" height="4" rx="2" className="fill-mist" />
      <rect x="19" y={top + 23} width="74" height="4" rx="2" className="fill-mist" />
      <rect x="19" y={top + 32} width="78" height="4" rx="2" className="fill-mist" />
      <rect x="19" y={top + 46} width="82" height="30" rx="3" className="fill-pine/10 stroke-pine/30" />
      <rect x="25" y={top + 55} width="40" height="4" rx="2" className="fill-pine/50" />
      <rect x="25" y={top + 64} width="56" height="4" rx="2" className="fill-mist" />
      <rect x="19" y={top + 86} width="80" height="4" rx="2" className="fill-mist" />
      <rect x="19" y={top + 95} width="70" height="4" rx="2" className="fill-mist" />
    </g>
  );
}

/** Safari's bar at the foot of the screen: address, then back, forward, share, bookmarks, tabs. */
function SafariBar({ ringShare }: { ringShare: boolean }) {
  return (
    <g>
      <rect x="17" y="146" width="86" height="14" rx="7" className="fill-mist/80" />
      <rect x="40" y="151.5" width="40" height="3" rx="1.5" className="fill-sage/60" />
      <g fill="none" strokeWidth="1.8">
        <path d="M27 169l-5 5 5 5" className="stroke-ink" />
        <path d="M40 169l5 5-5 5" className="stroke-mist" />
        {ringShare ? <circle cx="60" cy="173" r="10.5" className={RING} strokeWidth="2.5" /> : null}
        <path d="M56.5 170H54v10h12v-10h-2.5M60 176v-11M57 168l3-3 3 3" className="stroke-ink" />
        <rect x="74" y="169" width="10" height="10" rx="1.5" className="stroke-ink" />
        <path d="M79 169v10" className="stroke-ink" />
        <rect x="92" y="170.5" width="8" height="8" rx="1.5" className="stroke-ink" />
        <path d="M95 170.5V168h7.5v7.5H100" className="stroke-ink" />
      </g>
    </g>
  );
}

/** Chrome's bar at the top: address, tabs, and the three dots. */
function ChromeBar({ ringDots }: { ringDots: boolean }) {
  return (
    <g>
      <rect x="16" y="25" width="62" height="14" rx="7" className="fill-mist/80" />
      <rect x="27" y="30.5" width="38" height="3" rx="1.5" className="fill-sage/60" />
      <rect x="83" y="27.5" width="9" height="9" rx="2" fill="none" className="stroke-ink" strokeWidth="1.5" />
      {ringDots ? <circle cx="100" cy="32" r="8" className={RING} strokeWidth="2.5" /> : null}
      <circle cx="100" cy="28" r="1.5" className="fill-ink" />
      <circle cx="100" cy="32" r="1.5" className="fill-ink" />
      <circle cx="100" cy="36" r="1.5" className="fill-ink" />
    </g>
  );
}

function IphoneShare() {
  return (
    <>
      <PageLines top={30} />
      <SafariBar ringShare />
    </>
  );
}

function IphoneSheet() {
  const rows = [114, 128, 142, 156, 170];
  return (
    <>
      <PageLines top={30} />
      <rect x="11" y="9" width="98" height="182" rx="12" {...DIM} />
      <rect x="11" y="62" width="98" height="129" rx="12" className="fill-paper" />
      <rect x="19" y="70" width="14" height="14" rx="3" className="fill-mist" />
      <rect x="37" y="72" width="40" height="4" rx="2" className="fill-ink/60" />
      <rect x="37" y="79" width="28" height="3" rx="1.5" className="fill-mist" />
      <path d="M95 73l5 5m0-5l-5 5" fill="none" className="stroke-sage" strokeWidth="1.5" />
      {[27, 47, 67, 87].map((cx) => (
        <circle key={cx} cx={cx} cy="100" r="7" className="fill-mist" />
      ))}
      <rect x="17" y="114" width="86" height="70" rx="5" className="fill-surface stroke-mist" />
      {rows.slice(1).map((y) => (
        <path key={y} d={`M17 ${y}h86`} className="stroke-mist" />
      ))}
      {/* "Add to Home Screen": the fourth row, with its plus in a square. */}
      <rect x="17" y="156" width="86" height="14" className="fill-brass/25" />
      {rows.map((y, i) =>
        i === 3 ? (
          <g key={y}>
            <rect x="22" y={y + 5.5} width="46" height="3" rx="1.5" className="fill-ink/70" />
            <rect x="90.5" y={y + 2.5} width="9" height="9" rx="2" fill="none" className="stroke-ink" strokeWidth="1.4" />
            <path d={`M95 ${y + 4.5}v5M92.5 ${y + 7}h5`} fill="none" className="stroke-ink" strokeWidth="1.4" />
          </g>
        ) : (
          <g key={y}>
            <rect x="22" y={y + 5.5} width={[34, 42, 30, 0, 38][i]} height="3" rx="1.5" className="fill-sage/50" />
            <circle cx="95" cy={y + 7} r="3.5" fill="none" className="stroke-sage/70" strokeWidth="1.3" />
          </g>
        ),
      )}
      <rect x="14.5" y="153.5" width="91" height="19" rx="5" fill="none" className="stroke-brass" strokeWidth="2.5" />
    </>
  );
}

function IphoneAdd() {
  return (
    <>
      <rect x="19" y="29" width="20" height="4" rx="2" className="fill-pine/60" />
      <rect x="47" y="29" width="28" height="4" rx="2" className="fill-ink/60" />
      <rect x="81" y="22" width="26" height="18" rx="9" className={RING} strokeWidth="2.5" />
      <rect x="88" y="29" width="12" height="4" rx="2" className="fill-pine" />
      <rect x="17" y="50" width="86" height="44" rx="6" className="fill-paper stroke-mist" />
      <AppIcon x={23} y={57} size={30} />
      <rect x="59" y="64" width="36" height="4" rx="2" className="fill-ink/70" />
      <rect x="59" y="74" width="28" height="3" rx="1.5" className="fill-mist" />
      <rect x="17" y="102" width="86" height="16" rx="5" className="fill-paper stroke-mist" />
      <rect x="22" y="108.5" width="40" height="3" rx="1.5" className="fill-ink/50" />
      <rect x="86" y="106" width="13" height="8" rx="4" className="fill-pine" />
      <circle cx="95" cy="110" r="3" className="fill-paper" />
      <rect x="19" y="126" width="74" height="3" rx="1.5" className="fill-mist" />
      <rect x="19" y="133" width="60" height="3" rx="1.5" className="fill-mist" />
    </>
  );
}

function AndroidDots() {
  return (
    <>
      <ChromeBar ringDots />
      <PageLines top={52} />
      <rect x="45" y="184" width="30" height="2.5" rx="1.25" className="fill-ink/40" />
    </>
  );
}

function AndroidMenu() {
  const rows = [36, 50, 64, 78, 92, 106, 120];
  return (
    <>
      <ChromeBar ringDots={false} />
      <PageLines top={52} />
      <rect x="42" y="15" width="66" height="128" rx="6" fill="black" fillOpacity="0.08" />
      <rect x="40" y="13" width="66" height="128" rx="6" className="fill-paper stroke-mist" />
      {[49, 61, 73, 85, 97].map((cx) => (
        <circle key={cx} cx={cx} cy="24" r="3" className="fill-mist" />
      ))}
      {/* "Add to Home screen" or "Install app": the fifth row, a phone with an arrow. */}
      <rect x="40" y="92" width="66" height="14" className="fill-brass/25" />
      {rows.map((y, i) =>
        i === 4 ? (
          <g key={y}>
            <rect x="46" y={y + 2.5} width="6" height="9" rx="1.2" fill="none" className="stroke-ink" strokeWidth="1.3" />
            <path d={`M49 ${y + 4.5}v3.5M47.8 ${y + 6.8} 49 ${y + 8}l1.2-1.2`} fill="none" className="stroke-ink" strokeWidth="1.1" />
            <rect x="56" y={y + 5.5} width="40" height="3" rx="1.5" className="fill-ink/70" />
          </g>
        ) : (
          <g key={y}>
            <rect x="46" y={y + 4} width="6" height="6" rx="1.5" fill="none" className="stroke-sage/70" strokeWidth="1.2" />
            <rect x="56" y={y + 5.5} width={[30, 36, 26, 38, 0, 32, 24][i]} height="3" rx="1.5" className="fill-sage/50" />
          </g>
        ),
      )}
      <rect x="37.5" y="89.5" width="71" height="19" rx="5" fill="none" className="stroke-brass" strokeWidth="2.5" />
      <rect x="45" y="184" width="30" height="2.5" rx="1.25" className="fill-ink/40" />
    </>
  );
}

function AndroidInstall() {
  return (
    <>
      <ChromeBar ringDots={false} />
      <PageLines top={52} />
      <rect x="11" y="9" width="98" height="182" rx="12" {...DIM} />
      <rect x="19" y="66" width="82" height="70" rx="10" className="fill-paper" />
      <rect x="27" y="76" width="44" height="4.5" rx="2.25" className="fill-ink/70" />
      <AppIcon x={27} y={88} size={18} line={24} />
      <rect x="50" y="92" width="36" height="3.5" rx="1.75" className="fill-ink/60" />
      <rect x="50" y="99" width="26" height="3" rx="1.5" className="fill-mist" />
      <rect x="40" y="121" width="18" height="3.5" rx="1.75" className="fill-pine/60" />
      <rect x="64" y="112" width="34" height="21" rx="10.5" className={RING} strokeWidth="2.5" />
      <rect x="68" y="116" width="26" height="13" rx="6.5" className="fill-pine" />
      <rect x="74" y="121" width="14" height="3" rx="1.5" className="fill-porcelain" />
      <rect x="45" y="184" width="30" height="2.5" rx="1.25" className="fill-ink/40" />
    </>
  );
}

const STEPS: Record<PhoneKind, (() => ReactNode)[]> = {
  iphone: [IphoneShare, IphoneSheet, IphoneAdd],
  android: [AndroidDots, AndroidMenu, AndroidInstall],
};

/** The screen at one step of adding Mizan to the home screen. */
export function StepPicture({
  kind,
  step,
  mirrored = false,
  className = "",
}: {
  kind: PhoneKind;
  step: number;
  /** Mirror for phones laid out right to left (Arabic). */
  mirrored?: boolean;
  className?: string;
}) {
  const Screen = STEPS[kind][step];
  return (
    <Phone kind={kind} mirrored={mirrored} className={className}>
      {Screen ? <Screen /> : null}
    </Phone>
  );
}

/** The home screen afterwards, with Mizan's icon among the others. */
export function HomeScreenPicture({ kind = "iphone", className = "" }: { kind?: PhoneKind; className?: string }) {
  const cols = [19, 41, 63, 85];
  const rows = [30, 56, 82, 108];
  return (
    <Phone kind={kind} mirrored={false} className={className}>
      <rect x="11" y="9" width="98" height="182" rx="12" className="fill-pine/15" />
      {rows.map((y) =>
        cols.map((x) =>
          x === 41 && y === 82 ? null : (
            <g key={`${x}-${y}`}>
              <rect x={x} y={y} width="16" height="16" rx="4" className="fill-paper/90" />
              <rect x={x + 2} y={y + 19} width="12" height="2" rx="1" className="fill-ink/25" />
            </g>
          ),
        ),
      )}
      <circle cx="49" cy="91" r="15" className={RING} strokeWidth="2.5" />
      <AppIcon x={41} y={82} size={16} line={30} />
      <rect x="43" y="101" width="12" height="2" rx="1" className="fill-ink/70" />
      <rect x="16" y="160" width="88" height="24" rx="9" className="fill-paper/50" />
      {[22, 44, 66, 88].map((x) => (
        <rect key={x} x={x - 1} y="164" width="16" height="16" rx="4" className="fill-paper/90" />
      ))}
    </Phone>
  );
}

/** Mizan's icon on its own, for a slide or a heading. */
export function MizanIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" className={className} aria-hidden="true" focusable="false">
      <AppIcon x={0} y={0} size={512} />
    </svg>
  );
}
