"use client";

// How the reader looks, chosen per device: theme, text size, spacing,
// alignment, typeface and a daily reading goal. Stored in localStorage and
// mirrored onto <html data-*> where the reader's CSS picks it up.

import { useSyncExternalStore } from "react";

export type ReadingSize = "s" | "m" | "l" | "xl";
export type ReaderTheme = "paper" | "sepia" | "night";
export type ReaderSpacing = "cozy" | "airy";
export type ReaderAlign = "left" | "justify";
export type ReaderFont = "serif" | "sans";
export type ReaderLayout = "pages" | "scroll";

export type ReaderPrefs = {
  size: ReadingSize;
  theme: ReaderTheme;
  spacing: ReaderSpacing;
  align: ReaderAlign;
  font: ReaderFont;
  layout: ReaderLayout;
  /** Minutes a day. */
  goal: number;
};

export const DEFAULT_PREFS: ReaderPrefs = { size: "m", theme: "paper", spacing: "airy", align: "left", font: "serif", layout: "pages", goal: 20 };

const KEY = "bw-reader";
const OLD_SIZE_KEY = "bw-reading-size";
const listeners = new Set<() => void>();
let cache: ReaderPrefs | null = null;

function read(): ReaderPrefs {
  if (cache) return cache;
  let prefs = DEFAULT_PREFS;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) prefs = { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<ReaderPrefs>) };
    else {
      const old = localStorage.getItem(OLD_SIZE_KEY);
      if (old === "s" || old === "l") prefs = { ...DEFAULT_PREFS, size: old };
    }
  } catch {
    // Private mode or bad JSON: defaults.
  }
  cache = prefs;
  return prefs;
}

function apply(p: ReaderPrefs) {
  const d = document.documentElement.dataset;
  d.text = p.size;
  d.readerTheme = p.theme;
  d.spacing = p.spacing;
  d.align = p.align;
  d.readerFont = p.font;
  d.layout = p.layout;
}

/** Puts the saved look on <html>. Called once when the app starts. */
export function applyReadingSize() {
  apply(read());
}

export function setReaderPrefs(change: Partial<ReaderPrefs>) {
  const next = { ...read(), ...change };
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // The choice lasts for this page only.
  }
  apply(next);
  for (const l of listeners) l();
}

export function useReaderPrefs(): ReaderPrefs {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    read,
    () => DEFAULT_PREFS,
  );
}

export const setReadingSize = (size: ReadingSize) => setReaderPrefs({ size });
export const useReadingSize = (): ReadingSize => useReaderPrefs().size;
