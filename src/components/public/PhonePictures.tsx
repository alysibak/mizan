import type { ReactNode } from "react";
import PageHost from "@/components/public/PageHost";
import type { Messages } from "@/i18n/messages/en";

// Pictures for "Put Mizan on your phone": a phone at each step of adding
// Mizan to the home screen, with a red ring round the one thing to tap.
//
// The page in each phone is a real screenshot of Mizan's home page in that
// language (public/phone, made by scripts/phone-screenshots.mjs). Everything
// on top of it (the browser's bars, menus, share sheets and dialogs) is
// drawn here, from memory of each browser and its makers' help pages, as of
// December 2026: check them against real phones after each year's releases.
// The menus' words are text, from the page's own messages, never part of an
// image; no browser's logo appears. Sizes are shares of the phone's width
// (cqw), so a picture scales as a whole.

export type PhoneKind = "iphone" | "android";

export type PhoneLabels = Messages["phone"]["labels"];

/** What every step's picture needs. */
export interface PictureProps {
  labels: PhoneLabels;
  /** The screenshot of Mizan in this page's language. */
  shot: string;
  /** Laid out right to left, as a phone set to Arabic is. */
  rtl: boolean;
}

/** The red ring round the thing to tap. */
const RING = "[outline:1.5cqw_solid_#d70015] [outline-offset:0.6cqw]";
const SHEET_SHADOW = "shadow-[0_1.5cqw_6cqw_rgba(0,0,0,0.28)]";

/** Mizan's own icon (src/app/icon.svg), drawn small. A thicker line keeps the scale visible at the smallest sizes. */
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
      <circle cx="256" cy="138" r="13" fill="#A9874F" />
    </g>
  );
}

/** Mizan's icon on its own, for a slide, a heading or a drawn screen. */
export function MizanIcon({ className = "", line }: { className?: string; line?: number }) {
  return (
    <svg viewBox="0 0 512 512" className={className} aria-hidden="true" focusable="false">
      <AppIcon x={0} y={0} size={512} line={line} />
    </svg>
  );
}

// Outline icons on a 24-unit grid, as the browsers draw them.
const ICONS = {
  back: "M15 5l-7 7 7 7",
  forward: "M9 5l7 7-7 7",
  share: "M8.5 9.5H7a1 1 0 0 0-1 1V20a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-9.5a1 1 0 0 0-1-1h-1.5M12 3v11.5M8.5 6.5 12 3l3.5 3.5",
  book: "M3.5 5.5C6 4.4 9 4.6 12 6.4c3-1.8 6-2 8.5-.9V19c-2.5-1.1-5.5-.9-8.5.9-3-1.8-6-2-8.5-.9ZM12 6.4v13.5",
  plus: "M12 5v14M5 12h14",
  plusSquare: "M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM12 8v8M8 12h8",
  plusCircle: "M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18ZM12 8v8M8 12h8",
  copy: "M9 8h10a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1ZM5 16H4.5a.5.5 0 0 1-.5-.5v-11a.5.5 0 0 1 .5-.5h11a.5.5 0 0 1 .5.5V5",
  print: "M7 9V3.5h10V9M7 17H4.5a.5.5 0 0 1-.5-.5v-7a.5.5 0 0 1 .5-.5h15a.5.5 0 0 1 .5.5v7a.5.5 0 0 1-.5.5H17M7 14h10v7H7Z",
  home: "M4 10.5 12 4l8 6.5V20h-5.5v-6h-5v6H4Z",
  star: "M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8Z",
  clock: "M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18ZM12 7.5V12l3 2",
  download: "M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14",
  menu: "M4 6.5h16M4 12h16M4 17.5h16",
  tabs: "M8 8h11a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1ZM4 15V5a1 1 0 0 1 1-1h10",
  lock: "M7 11h10a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1ZM9 11V8a3 3 0 0 1 6 0v3",
  grid: "M4.5 4.5h6v6h-6ZM13.5 4.5h6v6h-6ZM4.5 13.5h6v6h-6ZM13.5 13.5h6v6h-6Z",
  incognito: "M3 11.5h18M6 11.5l2-6h8l2 6M7.5 18.5a2.5 2.5 0 1 0 0-.01M16.5 18.5a2.5 2.5 0 1 0 0-.01M10 17.5c1.3-.7 2.7-.7 4 0",
  addPhone: "M8 2.5h8a1.5 1.5 0 0 1 1.5 1.5v16a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 20V4A1.5 1.5 0 0 1 8 2.5ZM12 7.5v7M9 11.5l3 3 3-3",
  gear: "M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6ZM12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1",
  close: "M7 7l10 10M17 7 7 17",
} as const;

type IconName = keyof typeof ICONS;

/** Icons that point one way, turned for a phone laid out right to left. */
const POINTING: ReadonlySet<IconName> = new Set(["back", "forward"]);

function Icon({ name, rtl = false, className = "h-[6cqw] w-[6cqw]" }: { name: IconName; rtl?: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className + " shrink-0" + (rtl && POINTING.has(name) ? " -scale-x-100" : "")}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={ICONS[name]} />
    </svg>
  );
}

/** Three dots, side by side or one above another. */
function Dots({ upright = false }: { upright?: boolean }) {
  return (
    <span className={"flex items-center justify-center gap-[0.9cqw]" + (upright ? " flex-col" : "")}>
      {[0, 1, 2].map((i) => (
        <span key={i} className="h-[1.3cqw] w-[1.3cqw] rounded-full bg-current" />
      ))}
    </span>
  );
}

/** A phone: its frame, the screen inside, and its notch or camera. */
function Phone({ kind, rtl, children }: { kind: PhoneKind; rtl: boolean; children: ReactNode }) {
  return (
    <div aria-hidden="true" className="w-full select-none [container-type:inline-size]">
      <div className="rounded-[12cqw] bg-[#1f2123] p-[2.4cqw] shadow-[0_1px_3px_rgba(0,0,0,0.3)]">
        <div
          dir={rtl ? "rtl" : "ltr"}
          className="relative flex aspect-[9/19] flex-col overflow-hidden rounded-[9.8cqw] bg-white text-start text-[4.6cqw] leading-tight text-[#1c1c1e]"
        >
          {children}
          {kind === "iphone" ? (
            <>
              <span className="absolute left-1/2 top-[2.4cqw] h-[6.4cqw] w-[25cqw] -translate-x-1/2 rounded-full bg-black" />
              <span className="absolute bottom-[1.8cqw] left-1/2 h-[1.3cqw] w-[34cqw] -translate-x-1/2 rounded-full bg-black/85" />
            </>
          ) : (
            <>
              <span className="absolute left-1/2 top-[3cqw] h-[4cqw] w-[4cqw] -translate-x-1/2 rounded-full bg-black" />
              <span className="absolute bottom-[1.8cqw] left-1/2 h-[1cqw] w-[28cqw] -translate-x-1/2 rounded-full bg-black/70" />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/** The clock and battery across the top. */
function StatusBar({ className = "bg-white" }: { className?: string }) {
  return (
    <div className={"flex h-[10.5cqw] shrink-0 items-center justify-between px-[8cqw] pt-[1cqw] " + className}>
      <span dir="ltr" className="text-[4cqw] font-semibold">
        9:41
      </span>
      <span dir="ltr" className="flex items-center gap-[1.2cqw]">
        <span className="flex items-end gap-[0.5cqw]">
          {[1.2, 1.8, 2.4, 3].map((h) => (
            <span key={h} className="w-[0.8cqw] rounded-[0.3cqw] bg-current" style={{ height: `${h}cqw` }} />
          ))}
        </span>
        <span className="flex h-[3cqw] w-[6cqw] rounded-[0.9cqw] border-[0.4cqw] border-current p-[0.3cqw]">
          <span className="w-4/5 rounded-[0.3cqw] bg-current" />
        </span>
      </span>
    </div>
  );
}

/** Mizan's page, as a real screenshot. */
function Page({ shot }: { shot: string }) {
  return (
    <div className="relative min-h-0 flex-1 overflow-hidden bg-[#f3f5f1]">
      {/* A plain image: one small file, the same for every picture on the page. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={shot} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover object-top" />
    </div>
  );
}

/** Shade over the page while a sheet or a dialog is open. */
function Dim() {
  return <span className="absolute inset-0 bg-black/40" />;
}

/** A round button in a browser's bar. */
function Round({ ring = false, plain = false, children }: { ring?: boolean; plain?: boolean; children: ReactNode }) {
  return (
    <span
      className={
        "flex h-[10cqw] w-[10cqw] shrink-0 items-center justify-center rounded-full" +
        (plain ? "" : " bg-[#ebebed]") +
        (ring ? " " + RING : "")
      }
    >
      {children}
    </span>
  );
}

/** An address bar, with this site's address in it. */
function Address({ className = "bg-[#ebebed]", lock = true, end }: { className?: string; lock?: boolean; end?: ReactNode }) {
  return (
    <span className={"flex h-[10cqw] min-w-0 flex-1 items-center gap-[1.5cqw] rounded-full px-[3cqw] " + className}>
      {lock ? <Icon name="lock" className="h-[3.6cqw] w-[3.6cqw] text-[#3c3c43]" /> : null}
      <span dir="ltr" className="min-w-0 flex-1 truncate text-center text-[4.2cqw]">
        <PageHost />
      </span>
      {end}
    </span>
  );
}

/** A row in a menu or a sheet: its words, and its icon before or after them. */
function Row({
  label,
  icon,
  ring = false,
  iconFirst = false,
  className = "",
}: {
  label: string;
  icon: IconName;
  ring?: boolean;
  iconFirst?: boolean;
  className?: string;
}) {
  return (
    <span
      className={
        "flex min-h-[10cqw] items-center gap-[3cqw] rounded-[2.4cqw] px-[3.5cqw] py-[1.6cqw] text-[4.3cqw] " +
        (iconFirst ? "" : "justify-between ") +
        (ring ? RING + " bg-white " : "") +
        className
      }
    >
      {iconFirst ? <Icon name={icon} className="h-[5.4cqw] w-[5.4cqw] text-[#444746]" /> : null}
      <span className="min-w-0">{label}</span>
      {iconFirst ? null : <Icon name={icon} className="h-[5.4cqw] w-[5.4cqw] text-[#1c1c1e]" />}
    </span>
  );
}

/** Mizan's name and address, as a sheet or a dialog shows the page being added. */
function ThisPage({ size = "h-[11cqw] w-[11cqw]" }: { size?: string }) {
  return (
    <span className="flex min-w-0 items-center gap-[3cqw]">
      <MizanIcon className={size + " shrink-0"} line={24} />
      <span className="min-w-0">
        <span className="block font-semibold">Mizan</span>
        <span dir="ltr" className="block truncate text-[3.8cqw] text-[#5f6368]">
          <PageHost />
        </span>
      </span>
    </span>
  );
}

// ---- Safari and Chrome on an iPhone -------------------------------------

/** Safari's bar at the foot of the screen since iOS 26: back, the address, and •••. */
function SafariBar({ rtl, ringMore = false }: { rtl: boolean; ringMore?: boolean }) {
  return (
    <div className="flex shrink-0 items-center gap-[2.4cqw] bg-white px-[4cqw] pb-[7cqw] pt-[2.4cqw]">
      <Round>
        <Icon name="back" rtl={rtl} className="h-[5cqw] w-[5cqw]" />
      </Round>
      <Address />
      <Round ring={ringMore}>
        <Dots />
      </Round>
    </div>
  );
}

/** Safari's bars before iOS 26: the address, then back, forward, Share, bookmarks and tabs. */
function SafariOldBar({ rtl }: { rtl: boolean }) {
  return (
    <div className="shrink-0 bg-[#f6f6f7] px-[4cqw] pb-[7cqw] pt-[2.4cqw]">
      <Address className="bg-[#e3e3e8]" />
      <div className="mt-[2.4cqw] flex items-center justify-between px-[1cqw] text-[#0066cc]">
        <Icon name="back" rtl={rtl} />
        <Icon name="forward" rtl={rtl} className="h-[6cqw] w-[6cqw] text-[#b4b4b9]" />
        <Round plain ring>
          <Icon name="share" />
        </Round>
        <Icon name="book" />
        <Icon name="tabs" />
      </div>
    </div>
  );
}

/** The iPhone's share sheet, from Safari or Chrome, with "Add to Home Screen" ringed. */
function ShareSheet({ labels, shot, rtl, top }: PictureProps & { top: ReactNode }) {
  return (
    <>
      {top}
      <Page shot={shot} />
      <SafariBar rtl={rtl} />
      <Dim />
      <div className="absolute inset-x-0 bottom-0 top-[24cqw] rounded-t-[6cqw] bg-[#f2f2f7] px-[4cqw] pt-[4cqw]">
        <div className="flex items-center justify-between gap-[2cqw]">
          <ThisPage />
          <span className="flex h-[7cqw] w-[7cqw] shrink-0 items-center justify-center rounded-full bg-[#e3e3e8] text-[#636366]">
            <Icon name="close" className="h-[4cqw] w-[4cqw]" />
          </span>
        </div>
        <div className="mt-[4cqw] flex justify-between px-[1cqw]">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="h-[13cqw] w-[13cqw] rounded-[3cqw] bg-[#dcdce1]" />
          ))}
        </div>
        <div className="mt-[4cqw] rounded-[3cqw] bg-white">
          <Row label={labels.copy} icon="copy" />
        </div>
        <div className="mt-[3cqw] space-y-[1cqw] rounded-[3cqw] bg-white py-[0.5cqw]">
          <Row label={labels.addHome} icon="plusSquare" ring />
          <Row label={labels.print} icon="print" />
        </div>
      </div>
    </>
  );
}

/** "Add to Home Screen", with Mizan's icon and name, and "Add" ringed. */
function AddScreen({ labels }: PictureProps) {
  return (
    <>
      <StatusBar className="bg-[#f2f2f7]" />
      <div className="flex shrink-0 items-center justify-between gap-[2cqw] bg-[#f2f2f7] px-[4cqw] pb-[3cqw] pt-[2cqw]">
        <span className="shrink-0 text-[4.2cqw] text-[#0066cc]">{labels.cancel}</span>
        <span className="min-w-0 truncate text-[3.9cqw] font-semibold">{labels.addHome}</span>
        <span className={"shrink-0 rounded-full px-[2cqw] py-[1cqw] text-[4.2cqw] font-semibold text-[#0066cc] " + RING}>
          {labels.add}
        </span>
      </div>
      <div className="flex-1 bg-[#f2f2f7] px-[4cqw] pt-[3cqw]">
        <div className="rounded-[3cqw] bg-white p-[3.5cqw]">
          <ThisPage size="h-[14cqw] w-[14cqw]" />
        </div>
      </div>
      {/* The keyboard that opens for the name. */}
      <div className="shrink-0 space-y-[2cqw] bg-[#d1d3d9] px-[1.5cqw] pb-[9cqw] pt-[2.5cqw]">
        {[10, 9, 7].map((keys) => (
          <div key={keys} className="flex justify-center gap-[1.2cqw]">
            {Array.from({ length: keys }, (_, i) => (
              <span key={i} className="h-[7cqw] w-[8cqw] rounded-[1.2cqw] bg-white" />
            ))}
          </div>
        ))}
      </div>
    </>
  );
}

function SafariMore({ shot, rtl }: PictureProps) {
  return (
    <>
      <StatusBar />
      <Page shot={shot} />
      <SafariBar rtl={rtl} ringMore />
    </>
  );
}

function SafariMenu({ labels, shot, rtl }: PictureProps) {
  return (
    <>
      <StatusBar />
      <Page shot={shot} />
      <SafariBar rtl={rtl} />
      <div className={"absolute bottom-[20cqw] end-[4cqw] w-[66cqw] space-y-[1cqw] rounded-[4.5cqw] bg-white p-[1.5cqw] " + SHEET_SHADOW}>
        <Row label={labels.share} icon="share" ring />
        <Row label={labels.bookmarks} icon="book" />
        <Row label={labels.newTab} icon="plusSquare" />
      </div>
    </>
  );
}

function SafariShareSheet(props: PictureProps) {
  return <ShareSheet {...props} top={<StatusBar />} />;
}

function SafariOldShare({ shot, rtl }: PictureProps) {
  return (
    <>
      <StatusBar />
      <Page shot={shot} />
      <SafariOldBar rtl={rtl} />
    </>
  );
}

/** Chrome's bar at the top on an iPhone: the address, with Share at its end. */
function IosChromeTop({ ringShare = false }: { ringShare?: boolean }) {
  return (
    <div className="shrink-0 bg-white px-[3.5cqw] pb-[2.5cqw]">
      <Address
        className="bg-[#eef0f3] pe-[1cqw]"
        end={
          <span className={"flex h-[8cqw] w-[8cqw] shrink-0 items-center justify-center rounded-full" + (ringShare ? " " + RING : "")}>
            <Icon name="share" className="h-[5cqw] w-[5cqw]" />
          </span>
        }
      />
    </div>
  );
}

/** Chrome's toolbar at the foot on an iPhone. */
function IosChromeFoot({ rtl }: { rtl: boolean }) {
  return (
    <div className="flex shrink-0 items-center justify-between bg-white px-[6cqw] pb-[7cqw] pt-[2.4cqw]">
      <Icon name="back" rtl={rtl} />
      <Icon name="forward" rtl={rtl} className="h-[6cqw] w-[6cqw] text-[#b4b4b9]" />
      <Icon name="plus" />
      <Icon name="tabs" />
      <Dots />
    </div>
  );
}

function IosChromeShare({ shot, rtl }: PictureProps) {
  return (
    <>
      <StatusBar />
      <IosChromeTop ringShare />
      <Page shot={shot} />
      <IosChromeFoot rtl={rtl} />
    </>
  );
}

function IosChromeSheet(props: PictureProps) {
  return (
    <ShareSheet
      {...props}
      top={
        <>
          <StatusBar />
          <IosChromeTop />
        </>
      }
    />
  );
}

// ---- Android ------------------------------------------------------------

/** An address bar across the top, as Chrome, Samsung Internet and Edge put it. */
function AndroidTop({ children }: { children?: ReactNode }) {
  return (
    <div className="flex shrink-0 items-center gap-[2cqw] bg-white px-[3cqw] pb-[2.5cqw]">
      <Address className="bg-[#eef0f3]" />
      {children}
    </div>
  );
}

/** A dialog or sheet that asks before adding Mizan. */
function AskDialog({
  title,
  cancel,
  confirm,
  filled = false,
  bottom = false,
}: {
  title: string;
  cancel: string;
  confirm: string;
  /** The confirming button is a filled pill. */
  filled?: boolean;
  /** Rises from the foot of the screen, as a sheet. */
  bottom?: boolean;
}) {
  return (
    <div
      className={
        "absolute rounded-[5cqw] bg-white p-[5cqw] " +
        (bottom ? "inset-x-[3cqw] bottom-[6cqw]" : "inset-x-[6cqw] top-[46cqw]") +
        " " +
        SHEET_SHADOW
      }
    >
      <span className="block text-[5cqw] font-semibold">{title}</span>
      <span className="mt-[4cqw] block">
        <ThisPage />
      </span>
      <span className="mt-[5cqw] flex items-center justify-end gap-[3cqw] text-[4.3cqw] font-semibold">
        <span className="px-[2cqw] py-[2cqw] text-[#0b57d0]">{cancel}</span>
        <span
          className={
            "rounded-full px-[4cqw] py-[2cqw] " + (filled ? "bg-[#0b57d0] text-white " : "text-[#0b57d0] ") + RING
          }
        >
          {confirm}
        </span>
      </span>
    </div>
  );
}

/** Chrome on Android: the address, the tab count, and ⋮. */
function ChromeTop({ ringDots = false }: { ringDots?: boolean }) {
  return (
    <AndroidTop>
      <span className="flex h-[6cqw] w-[6cqw] shrink-0 items-center justify-center rounded-[1.4cqw] border-[0.5cqw] border-[#1c1c1e] text-[3.4cqw] font-bold">
        1
      </span>
      <Round plain ring={ringDots}>
        <Dots upright />
      </Round>
    </AndroidTop>
  );
}

function ChromeDots({ shot }: PictureProps) {
  return (
    <>
      <StatusBar />
      <ChromeTop ringDots />
      <Page shot={shot} />
      <span className="h-[5cqw] shrink-0 bg-white" />
    </>
  );
}

function ChromeMenu({ labels, shot, rtl }: PictureProps) {
  return (
    <>
      <StatusBar />
      <ChromeTop />
      <Page shot={shot} />
      <span className="h-[5cqw] shrink-0 bg-white" />
      <div className={"absolute end-[2.5cqw] top-[11cqw] w-[74cqw] rounded-[3cqw] bg-white py-[2cqw] " + SHEET_SHADOW}>
        <span className="flex items-center justify-between px-[4cqw] pb-[2cqw] text-[#444746]">
          <Icon name="back" rtl={rtl} className="h-[5.4cqw] w-[5.4cqw]" />
          <Icon name="star" className="h-[5.4cqw] w-[5.4cqw]" />
          <Icon name="download" className="h-[5.4cqw] w-[5.4cqw]" />
          <Icon name="share" className="h-[5.4cqw] w-[5.4cqw]" />
        </span>
        <span className="block space-y-[1cqw] px-[1.5cqw]">
          <Row label={labels.chromeNewTab} icon="plusSquare" iconFirst />
          <Row label={labels.chromeIncognito} icon="incognito" iconFirst />
          <Row label={labels.history} icon="clock" iconFirst />
          <Row label={labels.downloads} icon="download" iconFirst />
          <Row label={labels.chromeInstall} icon="addPhone" iconFirst ring />
        </span>
      </div>
    </>
  );
}

function ChromeInstall({ labels, shot }: PictureProps) {
  return (
    <>
      <StatusBar />
      <ChromeTop />
      <Page shot={shot} />
      <span className="h-[5cqw] shrink-0 bg-white" />
      <Dim />
      <AskDialog title={labels.installTitle} cancel={labels.cancelAndroid} confirm={labels.install} filled />
    </>
  );
}

/** Samsung Internet's toolbar at the foot: back, forward, home, bookmarks, tabs and ☰. */
function SamsungFoot({ rtl, ringMenu = false }: { rtl: boolean; ringMenu?: boolean }) {
  return (
    <div className="relative flex shrink-0 items-center justify-between bg-[#fafafa] px-[3.5cqw] pb-[6cqw] pt-[2cqw] text-[#1c1c1e]">
      <Icon name="back" rtl={rtl} />
      <Icon name="forward" rtl={rtl} className="h-[6cqw] w-[6cqw] text-[#b4b4b9]" />
      <Icon name="home" />
      <Icon name="star" />
      <Icon name="tabs" />
      <Round plain ring={ringMenu}>
        <Icon name="menu" />
      </Round>
    </div>
  );
}

function SamsungMenuButton({ shot, rtl }: PictureProps) {
  return (
    <>
      <StatusBar />
      <AndroidTop />
      <Page shot={shot} />
      <SamsungFoot rtl={rtl} ringMenu />
    </>
  );
}

function SamsungMenu({ labels, shot, rtl }: PictureProps) {
  const cells: { label: string; icon: IconName; ring?: boolean }[] = [
    { label: labels.bookmarks, icon: "star" },
    { label: labels.history, icon: "clock" },
    { label: labels.downloads, icon: "download" },
    { label: labels.addPageTo, icon: "plus", ring: true },
  ];
  return (
    <>
      <StatusBar />
      <AndroidTop />
      <Page shot={shot} />
      <SamsungFoot rtl={rtl} />
      <span className="absolute inset-x-0 bottom-[18cqw] top-0 bg-black/40" />
      <div className={"absolute inset-x-[2.5cqw] bottom-[19cqw] grid grid-cols-4 gap-[1.5cqw] rounded-[5cqw] bg-white px-[2cqw] py-[4cqw] " + SHEET_SHADOW}>
        {cells.map((c) => (
          <span
            key={c.icon}
            className={
              "flex flex-col items-center gap-[1.5cqw] rounded-[2.4cqw] px-[0.5cqw] py-[1.5cqw] text-center text-[3.3cqw] " +
              (c.ring ? RING : "")
            }
          >
            <Icon name={c.icon} className="h-[6cqw] w-[6cqw] text-[#444746]" />
            <span>{c.label}</span>
          </span>
        ))}
      </div>
    </>
  );
}

function SamsungAddTo({ labels, shot, rtl }: PictureProps) {
  return (
    <>
      <StatusBar />
      <AndroidTop />
      <Page shot={shot} />
      <SamsungFoot rtl={rtl} />
      <Dim />
      <div className={"absolute inset-x-[3cqw] bottom-[6cqw] rounded-[5cqw] bg-white p-[4cqw] " + SHEET_SHADOW}>
        <span className="block px-[1cqw] pb-[2cqw] text-[5cqw] font-semibold">{labels.addPageTo}</span>
        <span className="block space-y-[1cqw]">
          <Row label={labels.bookmarks} icon="star" iconFirst />
          <Row label={labels.quickAccess} icon="grid" iconFirst />
          <Row label={labels.homeScreen} icon="home" iconFirst ring />
        </span>
      </div>
    </>
  );
}

function SamsungAdd({ labels, shot, rtl }: PictureProps) {
  return (
    <>
      <StatusBar />
      <AndroidTop />
      <Page shot={shot} />
      <SamsungFoot rtl={rtl} />
      <Dim />
      <AskDialog title={labels.addHomeTitle} cancel={labels.cancelAndroid} confirm={labels.add} bottom />
    </>
  );
}

/** Edge on Android: its toolbar at the foot, with the menu (•••) at the end. */
function EdgeFoot({ rtl, ringMenu = false }: { rtl: boolean; ringMenu?: boolean }) {
  return (
    <div className="flex shrink-0 items-center justify-between bg-[#f7f7f7] px-[4.5cqw] pb-[6cqw] pt-[2cqw]">
      <Icon name="back" rtl={rtl} />
      <Icon name="forward" rtl={rtl} className="h-[6cqw] w-[6cqw] text-[#b4b4b9]" />
      <Icon name="plusCircle" />
      <Icon name="tabs" />
      <Round plain ring={ringMenu}>
        <Dots />
      </Round>
    </div>
  );
}

function EdgeMenuButton({ shot, rtl }: PictureProps) {
  return (
    <>
      <StatusBar />
      <AndroidTop />
      <Page shot={shot} />
      <EdgeFoot rtl={rtl} ringMenu />
    </>
  );
}

function EdgeMenu({ labels, shot, rtl }: PictureProps) {
  return (
    <>
      <StatusBar />
      <AndroidTop />
      <Page shot={shot} />
      <EdgeFoot rtl={rtl} />
      <Dim />
      <div className={"absolute inset-x-0 bottom-0 rounded-t-[5cqw] bg-white px-[3cqw] pb-[8cqw] pt-[2.5cqw] " + SHEET_SHADOW}>
        <span className="mx-auto mb-[3cqw] block h-[1.2cqw] w-[10cqw] rounded-full bg-[#c4c7c5]" />
        <span className="block space-y-[1cqw]">
          <Row label={labels.history} icon="clock" iconFirst />
          <Row label={labels.downloads} icon="download" iconFirst />
          <Row label={labels.addToPhone} icon="addPhone" iconFirst ring />
          <Row label={labels.settings} icon="gear" iconFirst />
        </span>
      </div>
    </>
  );
}

function EdgeInstall({ labels, shot, rtl }: PictureProps) {
  return (
    <>
      <StatusBar />
      <AndroidTop />
      <Page shot={shot} />
      <EdgeFoot rtl={rtl} />
      <Dim />
      <AskDialog title={labels.addToPhone} cancel={labels.cancelAndroid} confirm={labels.install} filled bottom />
    </>
  );
}

/** The browsers with pictures, each a picture per step, in order. */
export const PICTURED = {
  /** Safari since iOS 26: Share is behind •••. */
  safari: [SafariMore, SafariMenu, SafariShareSheet, AddScreen],
  /** Safari before iOS 26: Share sits in the bar at the foot. */
  safariBar: [SafariOldShare, SafariShareSheet, AddScreen],
  "ios-chrome": [IosChromeShare, IosChromeSheet, AddScreen],
  chrome: [ChromeDots, ChromeMenu, ChromeInstall],
  samsung: [SamsungMenuButton, SamsungMenu, SamsungAddTo, SamsungAdd],
  edge: [EdgeMenuButton, EdgeMenu, EdgeInstall],
} satisfies Record<string, ((props: PictureProps) => ReactNode)[]>;

export type Pictured = keyof typeof PICTURED;

const ANDROID: ReadonlySet<Pictured> = new Set(["chrome", "samsung", "edge"]);

/** One step of adding Mizan to the home screen in one browser, drawn. */
export function StepPicture({ browser, step, ...props }: PictureProps & { browser: Pictured; step: number }) {
  const Screen = PICTURED[browser][step];
  return (
    <Phone kind={ANDROID.has(browser) ? "android" : "iphone"} rtl={props.rtl}>
      {Screen ? <Screen {...props} /> : null}
    </Phone>
  );
}

const RING_SVG = "fill-brass/25 stroke-brass";

/** The home screen afterwards, with Mizan's icon among the others. */
export function HomeScreenPicture({ kind = "iphone", className = "" }: { kind?: PhoneKind; className?: string }) {
  const cols = [19, 41, 63, 85];
  const rows = [30, 56, 82, 108];
  return (
    <svg
      viewBox="0 0 120 200"
      className={className}
      aria-hidden="true"
      focusable="false"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="5" y="2" width="110" height="196" rx="18" className="fill-paper stroke-ink" strokeWidth="2.5" />
      <rect x="11" y="9" width="98" height="182" rx="12" className="fill-surface" />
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
      <circle cx="49" cy="91" r="15" className={RING_SVG} strokeWidth="2.5" />
      <AppIcon x={41} y={82} size={16} line={30} />
      <rect x="43" y="101" width="12" height="2" rx="1" className="fill-ink/70" />
      <rect x="16" y="160" width="88" height="24" rx="9" className="fill-paper/50" />
      {[22, 44, 66, 88].map((x) => (
        <rect key={x} x={x - 1} y="164" width="16" height="16" rx="4" className="fill-paper/90" />
      ))}
      {kind === "iphone" ? (
        <rect x="47" y="12.5" width="26" height="7" rx="3.5" className="fill-ink" />
      ) : (
        <circle cx="60" cy="15.5" r="2.6" className="fill-ink" />
      )}
    </svg>
  );
}
