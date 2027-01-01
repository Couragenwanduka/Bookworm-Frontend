"use client";

// The reader's Listen choices (voice, speed, pitch), shared by Settings and
// the player bar so a change in one shows up in the other at once.

import { useEffect, useState, useSyncExternalStore } from "react";
import { rankVoices } from "./speech";

export type ListenPrefs = { voice: string | null; rate: number; pitch: number };

const KEYS = { voice: "bw-read-voice", rate: "bw-read-rate", pitch: "bw-read-pitch" } as const;
export const RATES = [0.8, 0.9, 1, 1.1, 1.25, 1.5];
const DEFAULT: ListenPrefs = { voice: null, rate: 1, pitch: 1 };

const listeners = new Set<() => void>();
let cache: ListenPrefs | null = null;

function get(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function read(): ListenPrefs {
  if (cache) return cache;
  cache = { voice: get(KEYS.voice), rate: Number(get(KEYS.rate)) || 1, pitch: Number(get(KEYS.pitch)) || 1 };
  return cache;
}

export function setListenPrefs(change: Partial<ListenPrefs>) {
  const next = { ...read(), ...change };
  try {
    for (const k of Object.keys(change) as (keyof ListenPrefs)[]) {
      const v = next[k];
      if (v === null) localStorage.removeItem(KEYS[k]);
      else localStorage.setItem(KEYS[k], String(v));
    }
  } catch {
    // Private mode: the choice lasts for this page.
  }
  cache = next;
  for (const l of listeners) l();
}

export function useListenPrefs(): ListenPrefs {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    read,
    () => DEFAULT,
  );
}

export const speechSupported = () => typeof window !== "undefined" && "speechSynthesis" in window;

/** English voices, best first. Some browsers load them after the page. */
export function useVoices(): SpeechSynthesisVoice[] {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  useEffect(() => {
    if (!speechSupported()) return;
    const load = () => setVoices(rankVoices(speechSynthesis.getVoices()));
    load();
    speechSynthesis.addEventListener("voiceschanged", load);
    return () => speechSynthesis.removeEventListener("voiceschanged", load);
  }, []);
  return voices;
}

/** The chosen voice, or the best one available. */
export function pickVoice(voices: SpeechSynthesisVoice[], name: string | null): SpeechSynthesisVoice | undefined {
  return voices.find((v) => v.name === name) ?? voices[0];
}

/** Says a short line in a voice, cutting off anything already speaking. */
export function preview(voice: SpeechSynthesisVoice, prefs: Pick<ListenPrefs, "rate" | "pitch">, text: string, onEnd?: () => void) {
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voice;
  u.lang = voice.lang;
  u.rate = prefs.rate;
  u.pitch = prefs.pitch;
  u.onend = () => onEnd?.();
  u.onerror = () => onEnd?.();
  speechSynthesis.speak(u);
}
