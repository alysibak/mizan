"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { IconMic } from "@/components/icons";
import { fmt, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages/en";
import type { DecimalMark } from "@/lib/calculator";
import { useHydrated } from "@/lib/client-store";
import { parseSpokenAmount, speechLang } from "@/lib/spoken-amount";

export type VoiceLabels = Messages["common"]["voice"];

/** The words on pages that are in English only (the same as en.common.voice). */
export const VOICE_EN: VoiceLabels = {
  speak: "Say the amount",
  listening: "Listening… say the amount",
  heard: "Heard “{text}”",
  notHeard: "No amount heard. Try again, or type it.",
  blocked: "The microphone is off for Mizan. You can allow it in your phone’s settings.",
};

const VoiceContext = createContext<{ locale: Locale; labels: VoiceLabels }>({ locale: "en", labels: VOICE_EN });

/** The language amounts are said in on these pages, and the words for the microphone. */
export function VoiceLanguage({ locale, labels, children }: { locale: Locale; labels: VoiceLabels; children: ReactNode }) {
  const value = useMemo(() => ({ locale, labels }), [locale, labels]);
  return <VoiceContext.Provider value={value}>{children}</VoiceContext.Provider>;
}

// The browser's speech recognition, where it has one (Chrome, Edge, Safari,
// Samsung Internet): only what is used here.
interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

function recognition(): (new () => Recognition) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as Record<string, (new () => Recognition) | undefined>;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/**
 * Say an amount instead of typing it. The browser listens (on most phones
 * its maker's speech service turns the sound into words); Mizan reads the
 * number in the words, here on the phone, and puts it in the box with what
 * was heard under it, so a wrong hearing shows.
 */
export function useSpokenAmount(decimal: DecimalMark, onAmount: (value: string) => void) {
  const { locale, labels } = useContext(VoiceContext);
  const hydrated = useHydrated();
  const supported = hydrated && recognition() !== null;
  const [listening, setListening] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const active = useRef<Recognition | null>(null);

  useEffect(() => () => active.current?.abort(), []);

  function toggle() {
    if (active.current) {
      active.current.stop();
      return;
    }
    const Recognition = recognition();
    if (!Recognition) return;
    const rec = new Recognition();
    rec.lang = speechLang(locale, navigator.language);
    rec.interimResults = false;
    rec.continuous = false;
    rec.maxAlternatives = 5;
    let settled = false;
    rec.onresult = (event) => {
      for (const alternative of Array.from(event.results[0] ?? [])) {
        const n = parseSpokenAmount(alternative.transcript, locale, decimal);
        if (n === null) continue;
        settled = true;
        onAmount(String(n).replace(".", decimal));
        setMessage(fmt(labels.heard, { text: alternative.transcript.trim() }));
        return;
      }
    };
    rec.onerror = (event) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        settled = true;
        setMessage(labels.blocked);
      }
    };
    rec.onend = () => {
      active.current = null;
      setListening(false);
      if (!settled) setMessage(labels.notHeard);
    };
    active.current = rec;
    setMessage(null);
    setListening(true);
    try {
      rec.start();
    } catch {
      active.current = null;
      setListening(false);
      setMessage(labels.notHeard);
    }
  }

  return { supported, listening, message, toggle, labels };
}

type Voice = ReturnType<typeof useSpokenAmount>;

/**
 * The microphone at the end of an amount box, inside the box's `relative`
 * wrapper; the box needs `pe-12` while it shows (`voice.supported`).
 */
export function SpeakButton({ voice, labelId }: { voice: Voice; labelId: string }) {
  if (!voice.supported) return null;
  return (
    <button
      type="button"
      className={
        "absolute inset-y-0 end-0 z-10 flex w-12 items-center justify-center " +
        (voice.listening ? "text-brass" : "text-sage hover:text-pine")
      }
      aria-label={voice.labels.speak}
      aria-describedby={labelId}
      aria-pressed={voice.listening}
      onClick={voice.toggle}
    >
      <IconMic className={"h-5 w-5" + (voice.listening ? " motion-safe:animate-pulse" : "")} />
    </button>
  );
}

/** Under the box: "Listening…", then what was heard, read out by screen readers too. */
export function SpeakStatus({ voice, id }: { voice: Voice; id: string }) {
  if (!voice.supported) return null;
  return (
    // A live line, not role="status": a page's own status message stays the
    // only one, and this is still read out when it changes.
    <p
      id={id}
      aria-live="polite"
      aria-atomic="true"
      className={voice.listening || voice.message ? "mt-1 text-sm text-sage" : "sr-only"}
    >
      {voice.listening ? voice.labels.listening : voice.message}
    </p>
  );
}
