"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import ReadAloud, { useDeviceVoice, voiceFor } from "@/components/ReadAloud";
import {
  IconArrow,
  IconBank,
  IconCash,
  IconClose,
  IconGoldBar,
  IconPause,
  IconPlay,
  IconReplay,
  IconSpeaker,
} from "@/components/icons";
import { fmt } from "@/i18n/config";
import { formatMoney } from "@/lib/money";
import { Money } from "@/components/home/Money";

export interface WatchLabels {
  open: string;
  length: string;
  title: string;
  /** One line for each part, with the guide's button names filled in. */
  captions: string[];
  pause: string;
  play: string;
  replay: string;
  close: string;
  start: string;
  listen: string;
  stop: string;
  /** The guide's own words, so the picture looks like what they will see. */
  stage: {
    have: string;
    kinds: [string, string, string];
    cash: string;
    bank: string;
    next: string;
    see: string;
    dueHint: string;
    /** "Your zakat this year", above the figure. */
    yours: string;
  };
}

interface Props {
  labels: WatchLabels;
  guideHref: string;
  locale: string;
  intl: string;
}

/** How long each part lasts, in milliseconds: about thirty seconds in all. */
const PARTS = [7500, 7500, 7500, 8500];
const STARTS = PARTS.map((_, i) => PARTS.slice(0, i).reduce((a, b) => a + b, 0));
const TOTAL = PARTS.reduce((a, b) => a + b, 0);

type Target = "cash" | "bank" | "box" | "next";
/** When, in each part, a finger touches something. */
const TOUCHES: { at: number; on: Target }[][] = [
  [
    { at: 1400, on: "cash" },
    { at: 3000, on: "bank" },
    { at: 5600, on: "next" },
  ],
  [
    { at: 700, on: "box" },
    { at: 5600, on: "next" },
  ],
  [
    { at: 700, on: "box" },
    { at: 5600, on: "next" },
  ],
  [],
];
const TOUCH_MS = 700;
/** Typing starts once the box is touched, a digit at a time. */
const TYPE_FROM = 1300;
const TYPE_EVERY = 300;
/** Cash, then the bank: 20,000 in all, and 2.5% of it is 500. */
const TYPED = ["2000", "18000"];
const EXAMPLE = { net: 20000, zakat: 500 };

function partAt(ms: number): number {
  let part = 0;
  STARTS.forEach((start, i) => {
    if (ms >= start) part = i;
  });
  return part;
}

function subscribeMotion(onChange: () => void): () => void {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const lessMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * "Watch how it works": the guide playing itself in about thirty seconds,
 * for someone who would rather see it once than read about it. A line under
 * the picture says what is happening (and is read out with the sound on).
 * People who ask their device for less motion get the four parts as still
 * pictures instead.
 */
export default function WatchHow({ labels, guideHref, locale, intl, className = "" }: Props & { className?: string }) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const still = useSyncExternalStore(subscribeMotion, lessMotion, () => false);

  // Opened once its content is there, so the first button inside takes focus.
  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
  }, [open]);

  const close = () => dialog.current?.close();

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={"group inline-flex min-h-[44px] items-center gap-2.5 text-start " + className}
      >
        <IconPlay className="h-4 w-4 shrink-0 text-pine" />
        <span className="text-label font-semibold text-pine underline decoration-pine/30 decoration-1 underline-offset-[0.25em] group-hover:decoration-pine">
          {labels.open}
        </span>
        <span className="text-sm text-sage">{labels.length}</span>
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={`${id}-title`}
        onClose={() => setOpen(false)}
        onClick={(e) => {
          // A tap on the dimmed backdrop, outside the panel, closes it.
          if (e.target === e.currentTarget) close();
        }}
        className="m-0 h-full max-h-none w-full max-w-none bg-paper p-0 text-ink backdrop:bg-ink/60 sm:m-auto sm:h-auto sm:max-h-[92vh] sm:max-w-md sm:rounded-sheet sm:border sm:border-mist sm:shadow-lift"
      >
        {open ? (
          <>
            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-mist bg-paper px-gutter py-2">
              <h2 id={`${id}-title`} className="font-serif text-2xl text-ink">
                {labels.title}
              </h2>
              <button
                type="button"
                onClick={close}
                aria-label={labels.close}
                className="-me-2 flex h-11 w-11 items-center justify-center text-sage hover:text-ink"
              >
                <IconClose className="h-6 w-6" />
              </button>
            </div>
            <div className="px-gutter pb-8 pt-4">
              {still ? (
                <Storyboard labels={labels} guideHref={guideHref} locale={locale} intl={intl} />
              ) : (
                <Player labels={labels} guideHref={guideHref} locale={locale} intl={intl} />
              )}
            </div>
          </>
        ) : null}
      </dialog>
    </>
  );
}

function Player({ labels, guideHref, locale, intl }: Props) {
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [sound, setSound] = useState(false);
  const speaks = useDeviceVoice(locale);
  const ended = elapsed >= TOTAL;
  const running = playing && !ended;
  const part = partAt(elapsed);
  const t = elapsed - STARTS[part];
  const caption = labels.captions[part];
  const money = (n: number) => formatMoney(n, "USD", intl);

  // The clock moves only while it plays.
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const tick = window.setInterval(() => {
      const now = performance.now();
      const step = now - last;
      last = now;
      setElapsed((e) => Math.min(TOTAL, e + step));
    }, 100);
    return () => window.clearInterval(tick);
  }, [running]);

  // With the sound on, each part's line is read out as the part starts.
  useEffect(() => {
    if (!sound || !playing || !speaks) return;
    const synth = window.speechSynthesis;
    const line = new SpeechSynthesisUtterance(caption);
    const voice = voiceFor(locale);
    line.lang = voice?.lang ?? locale;
    if (voice) line.voice = voice;
    synth.cancel();
    synth.speak(line);
    return () => synth.cancel();
  }, [sound, playing, speaks, caption, locale]);

  return (
    <div>
      {/* Four parts, each filling as it plays. */}
      <ol className="flex gap-1.5" aria-hidden>
        {PARTS.map((length, i) => (
          <li key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-mist">
            <div
              className="h-full bg-pine"
              style={{ width: `${ended || i < part ? 100 : i === part ? Math.min(100, (t / length) * 100) : 0}%` }}
            />
          </li>
        ))}
      </ol>
      <div className="pointer-events-none mt-3 select-none overflow-hidden rounded-card border border-mist bg-porcelain p-4" aria-hidden>
        <Stage part={part} t={t} live={running} labels={labels.stage} intl={intl} money={money} />
      </div>
      {/* Room for the longest line, so the buttons under it stay put. */}
      <div className="mt-4 grid">
        {labels.captions.map((line, i) => (
          <p key={i} className="invisible col-start-1 row-start-1 text-lg leading-snug" aria-hidden>
            {line}
          </p>
        ))}
        <p aria-live="polite" className="col-start-1 row-start-1 text-lg leading-snug text-ink">
          {caption}
        </p>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {/* One button that plays, pauses and starts again, so it keeps the focus. */}
        <button
          type="button"
          className="btn-ghost gap-2"
          onClick={() => {
            if (ended) {
              setElapsed(0);
              setPlaying(true);
            } else setPlaying((p) => !p);
          }}
        >
          {ended ? (
            <IconReplay className="h-5 w-5" />
          ) : playing ? (
            <IconPause className="h-5 w-5" />
          ) : (
            <IconPlay className="h-5 w-5" />
          )}
          {ended ? labels.replay : playing ? labels.pause : labels.play}
        </button>
        {/* Only where the device has a voice for the language. */}
        {speaks ? (
          <button type="button" className="btn-ghost gap-2" onClick={() => setSound((s) => !s)}>
            <IconSpeaker className="h-5 w-5" />
            {sound ? labels.stop : labels.listen}
          </button>
        ) : null}
      </div>
      <Link href={guideHref} className="btn-primary mt-5 w-full gap-2 py-3 text-base">
        {labels.start}
        <IconArrow />
      </Link>
    </div>
  );
}

/** Less motion: the four parts as still pictures, each under its line. */
function Storyboard({ labels, guideHref, locale, intl }: Props) {
  const money = (n: number) => formatMoney(n, "USD", intl);
  return (
    <div>
      <ReadAloud className="mb-3" text={labels.captions.join(" ")} lang={locale} listen={labels.listen} stop={labels.stop} />
      <ol className="space-y-6">
        {labels.captions.map((caption, i) => (
          <li key={i}>
            <p className="flex items-baseline gap-3 text-lg leading-snug text-ink">
              <span className="w-5 shrink-0 font-serif text-xl text-sage nums" aria-hidden>
                {i + 1}
              </span>
              {caption}
            </p>
            <div className="pointer-events-none mt-2 select-none rounded-card border border-mist bg-porcelain p-4" aria-hidden>
              <Stage part={i} t={Number.POSITIVE_INFINITY} live={false} still labels={labels.stage} intl={intl} money={money} />
            </div>
          </li>
        ))}
      </ol>
      <Link href={guideHref} className="btn-primary mt-6 w-full gap-2 py-3 text-base">
        {labels.start}
        <IconArrow />
      </Link>
    </div>
  );
}

/**
 * The guide's screens as a picture, at a moment `t` into a part. Drawn the
 * way the guide draws them, but nothing in it can be tapped.
 */
function Stage({
  part,
  t,
  live,
  still = false,
  labels,
  intl,
  money,
}: {
  part: number;
  t: number;
  live: boolean;
  still?: boolean;
  labels: WatchLabels["stage"];
  intl: string;
  money: (n: number) => string;
}) {
  const touching = (on: Target) => TOUCHES[part].find((x) => x.on === on && t >= x.at && t < x.at + TOUCH_MS);
  const touched = (on: Target) => TOUCHES[part].some((x) => x.on === on && t >= x.at + 150);
  const touch = (on: Target) => {
    const now = touching(on);
    return now ? <Touch key={`${part}-${on}-${now.at}`} /> : null;
  };
  const frame = still ? "" : "min-h-[15.5rem]";

  if (part === 0) {
    const kinds = [
      { Icon: IconCash, on: "cash" as const },
      { Icon: IconBank, on: "bank" as const },
      { Icon: IconGoldBar, on: null },
    ];
    return (
      <div className={frame}>
        <p className="font-serif text-xl leading-snug text-ink">{labels.have}</p>
        <ul className="mt-3 grid grid-cols-3 gap-2">
          {kinds.map(({ Icon, on }, i) => {
            const picked = on !== null && touched(on);
            return (
              <li
                key={i}
                className={"tile min-h-[84px] gap-2 p-2.5 text-xs " + (picked ? "tile-on" : "")}
              >
                <Icon className="!h-6 !w-6" />
                <span className="text-xs font-medium leading-snug text-ink">{labels.kinds[i]}</span>
                {on ? touch(on) : null}
              </li>
            );
          })}
        </ul>
        <Pressed label={labels.next} down={Boolean(touching("next"))}>
          {touch("next")}
        </Pressed>
      </div>
    );
  }

  if (part === 1 || part === 2) {
    const digits = TYPED[part - 1];
    const typed = t < TYPE_FROM ? "" : digits.slice(0, Math.floor((t - TYPE_FROM) / TYPE_EVERY) + 1);
    const focused = touched("box") && !still;
    const Icon = part === 1 ? IconCash : IconBank;
    return (
      <div className={frame}>
        <p className="flex items-start gap-2 font-serif text-xl leading-snug text-ink">
          <Icon className="mt-1 h-5 w-5 shrink-0 text-pine" />
          {part === 1 ? labels.cash : labels.bank}
        </p>
        <div
          className={
            "relative mt-4 flex min-h-[56px] items-center gap-3 rounded-control border-[1.5px] bg-surface px-3 " +
            (focused && !touched("next") ? "border-pine outline outline-2 outline-offset-2 outline-pine" : "border-edge")
          }
        >
          <span className="text-sm font-medium text-sage">USD</span>
          <span className="nums font-serif text-2xl text-ink" dir="ltr">
            {typed ? new Intl.NumberFormat(intl).format(Number(typed)) : ""}
            {live && focused && !touched("next") ? (
              <span className="ms-px inline-block h-5 w-px animate-pulse bg-ink align-middle" />
            ) : null}
          </span>
          {touch("box")}
        </div>
        <Pressed label={part === 2 ? labels.see : labels.next} down={Boolean(touching("next"))}>
          {touch("next")}
        </Pressed>
      </div>
    );
  }

  // The answer as the guide shows it: the zakat in gold on the night panel,
  // rising into place as it arrives.
  return (
    <div className={frame}>
      <div className="hero px-4 pb-4 pt-4">
        <p className="text-sm font-semibold text-nightSage">{labels.yours}</p>
        <p
          className={
            "mt-1.5 text-gold transition duration-300 ease-out motion-reduce:transition-none " +
            (t >= 300 ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0")
          }
        >
          <Money
            amount={EXAMPLE.zakat}
            currency="USD"
            locale={intl}
            quiet="figure-quiet"
            className="block font-serif text-[2.75rem] font-semibold leading-none"
          />
        </p>
        <p className="mt-2.5 text-sm text-nightSage">{fmt(labels.dueHint, { amount: money(EXAMPLE.net) })}</p>
      </div>
    </div>
  );
}

/** The guide's big button, pressed in when the finger is on it. */
function Pressed({ label, down, children }: { label: string; down: boolean; children?: ReactNode }) {
  return (
    <span
      className={
        "btn-primary relative mt-4 flex w-full py-2.5 text-base transition-transform " + (down ? "scale-[0.97]" : "")
      }
    >
      {label}
      {children}
    </span>
  );
}

/** Where the finger touches: a dot that spreads and fades. */
function Touch() {
  return (
    <span className="pointer-events-none absolute inset-0 m-auto h-10 w-10 animate-tap rounded-full bg-ink/30 ring-2 ring-ink/15" />
  );
}
