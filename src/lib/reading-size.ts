"use client";

import { useSyncExternalStore } from "react";

export type ReadingSize = "s" | "m" | "l";
const KEY = "bw-reading-size";
const listeners = new Set<() => void>();

function read(): ReadingSize {
  try {
    const v = localStorage.getItem(KEY);
    return v === "s" || v === "l" ? v : "m";
  } catch {
    return "m";
  }
}

/** Puts the saved size on <html>, where the reader's CSS picks it up. */
export function applyReadingSize() {
  document.documentElement.dataset.text = read();
}

export function setReadingSize(size: ReadingSize) {
  try {
    localStorage.setItem(KEY, size);
  } catch {
    // Private mode: the choice lasts for this page only.
  }
  document.documentElement.dataset.text = size;
  for (const l of listeners) l();
}

export function useReadingSize(): ReadingSize {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    read,
    () => "m",
  );
}
