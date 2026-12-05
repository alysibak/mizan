"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { BalanceScale } from "@/components/public/BalanceScale";
import ReadAloud, { useDeviceVoice, voiceFor } from "@/components/ReadAloud";
import {
  IconArrow,
  IconBank,
  IconCash,
  IconCheckCircle,
  IconGoldBar,
  IconPause,
  IconPlay,
  IconReplay,
  IconSpeaker,
} from "@/components/icons";
import { fmt } from "@/i18n/config";
import { formatMoney } from "@/lib/money";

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
    due: string;
    dueHint: string;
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
const EXAMPLE = { net: 20000, zakat: 500, nisab: 714 };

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
        className={"group flex min-h-[56px] items-center gap-3 text-start " + className}
      >
        <span
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-pine text-porcelain shadow-sm transition group-hover:bg-ink"
          aria-hidden
        >
          <IconPlay className="h-5 w-5 translate-x-px" />
        </span>
        <span>
          <span className="block font-medium text-ink underline-offset-4 group-hover:underline">{labels.open}</span>
          <span className="block text-sm text-sage">{labels.length}</span>
        </span>
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={`${id}-title`}
        onClose={() => setOpen(false)}
        onClick={(e) => {
          // A tap on the dimmed backdrop, outside the panel, closes it.
          if (e.target === e.currentTarget) close();
        }}
        className="m-0 h-full max-h-none w-full max-w-none bg-paper p-0 text-ink backdrop:bg-ink/60 sm:m-auto sm:h-auto sm:max-h-[92vh] sm:max-w-md sm:border sm:border-mist"
      >
        {open ? (
          <>
            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-mist bg-paper px-5 py-2">
              <h2 id={`${id}-title`} className="font-serif text-2xl text-ink">
                {labels.title}
              </h2>
              <button
                type="button"
                onClick={close}
                aria-label={labels.close}
                className="flex h-11 w-11 items-center justify-center text-3xl leading-none text-sage hover:text-ink"
              >
                ×
              </button>
            </div>
            <div className="px-5 pb-8 pt-4">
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
      <div className="card pointer-events-none mt-3 select-none overflow-hidden p-4" aria-hidden>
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
            <p className="flex items-start gap-3 text-lg leading-snug text-ink">
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-pine text-sm font-semibold text-porcelain"
                aria-hidden
              >
                {i + 1}
              </span>
              {caption}
            </p>
            <div className="card pointer-events-none mt-2 select-none p-4" aria-hidden>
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
                className={
                  "relative flex min-h-[88px] flex-col items-center justify-center gap-1.5 border-2 px-1 py-2 text-center transition " +
                  (picked ? "border-pine bg-pine/10" : "border-mist bg-surface")
                }
              >
                <Icon className={"h-7 w-7 " + (picked ? "text-pine" : "text-sage")} />
                <span className="text-xs font-medium leading-snug text-ink">{labels.kinds[i]}</span>
                {picked ? (
                  <span className="absolute end-1 top-1 text-pine">
                    <IconCheckCircle className="h-4 w-4" />
                  </span>
                ) : null}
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
        <div className="flex items-start gap-2">
          <Icon className="mt-0.5 h-7 w-7 shrink-0 text-pine" />
          <p className="font-serif text-xl leading-snug text-ink">{part === 1 ? labels.cash : labels.bank}</p>
        </div>
        <div
          className={
            "relative mt-4 flex min-h-[52px] items-center gap-3 rounded-card border bg-surface px-3 " +
            (focused && !touched("next") ? "border-pine ring-1 ring-pine/20" : "border-mist")
          }
        >
          <span className="text-xs text-sage">USD</span>
          <span className="nums text-lg text-ink" dir="ltr">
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

  return (
    <div className={frame}>
      <div className="flex items-start gap-2">
        <IconCheckCircle className="mt-1 h-7 w-7 shrink-0 text-pine" />
        <p className="font-serif text-3xl leading-tight text-pine nums">{fmt(labels.due, { amount: money(EXAMPLE.zakat) })}</p>
      </div>
      {/* The balance tips as the answer arrives. */}
      <BalanceScale
        net={t >= 400 ? EXAMPLE.net : 0}
        nisab={EXAMPLE.nisab}
        money={money}
        labels={{ you: "", nisab: "" }}
        width="max-w-[12rem]"
        className="mt-2"
        bare
      />
      <p className="mt-1 text-sm text-sage">{fmt(labels.dueHint, { amount: money(EXAMPLE.net) })}</p>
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
