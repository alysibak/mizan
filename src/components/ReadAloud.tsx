"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { pickVoice, sentences } from "@/lib/voices";
import { IconSpeaker } from "./icons";

/** The best-sounding voice the device has for this language, if any ("ur" matches "ur-PK"). */
export function voiceFor(lang: string): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  return pickVoice(window.speechSynthesis.getVoices(), lang);
}

function subscribe(onChange: () => void): () => void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return () => {};
  window.speechSynthesis.addEventListener?.("voiceschanged", onChange);
  return () => window.speechSynthesis.removeEventListener?.("voiceschanged", onChange);
}

/** Whether the device can speak this language; false until its voices have loaded. */
export function useDeviceVoice(lang: string): boolean {
  return useSyncExternalStore(subscribe, () => voiceFor(lang) !== null, () => false);
}

/**
 * Reads the text aloud with the device's own voice, for people who find
 * reading hard: the most natural voice it has for the language, a sentence
 * at a time. Nothing is sent anywhere. Hidden when the device has no voice
 * for the page's language, rather than reading Urdu in an English voice.
 */
export default function ReadAloud({
  text,
  lang,
  listen,
  stop,
  className = "",
  withLabel = false,
}: {
  text: string;
  lang: string;
  listen: string;
  stop: string;
  className?: string;
  /** The word beside the speaker, where there is a line for it (the guide). */
  withLabel?: boolean;
}) {
  const available = useDeviceVoice(lang);
  const [speaking, setSpeaking] = useState(false);
  const current = useRef<SpeechSynthesisUtterance | null>(null);
  // Each reading has a number; sentences cancelled from an earlier one report
  // back late and must not flip the button.
  const run = useRef(0);

  // Stop when the text changes (a new step) or the page is left.
  useEffect(() => {
    return () => {
      if (current.current) window.speechSynthesis.cancel();
    };
  }, [text]);

  if (!available) return null;

  function toggle() {
    const synth = window.speechSynthesis;
    const id = ++run.current;
    if (speaking) {
      synth.cancel();
      current.current = null;
      setSpeaking(false);
      return;
    }
    synth.cancel();
    const voice = voiceFor(lang);
    const done = () => {
      if (id !== run.current) return;
      current.current = null;
      setSpeaking(false);
    };
    const parts = sentences(text);
    parts.forEach((part, i) => {
      const utterance = new SpeechSynthesisUtterance(part);
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      }
      utterance.rate = 0.95;
      utterance.onerror = done;
      if (i === parts.length - 1) {
        utterance.onend = done;
        current.current = utterance;
      }
      synth.speak(utterance);
    });
    setSpeaking(parts.length > 0);
  }

  // A speaker beside a heading, no circle behind it: the words are its
  // accessible name and tooltip, and shown beside it where there is room.
  const label = speaking ? stop : listen;
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={withLabel ? undefined : label}
      title={label}
      className={
        "inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-control text-pine transition-colors " +
        (withLabel ? "-ms-1 px-1 text-label font-semibold hover:text-ink " : "min-w-[44px] hover:bg-pine/[0.07] ") +
        (speaking && !withLabel ? "bg-pine/[0.07] " : "") +
        className
      }
    >
      {speaking ? (
        <span className="flex h-5 w-5 items-center justify-center" aria-hidden>
          <span className="block h-3 w-3 rounded-[2px] bg-current" />
        </span>
      ) : (
        <IconSpeaker className="h-5 w-5" />
      )}
      {withLabel ? <span>{label}</span> : null}
    </button>
  );
}
