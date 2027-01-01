"use client";

// Real minutes spent reading, counted while the reader page is visible and the
// person has scrolled, tapped or pressed a key in the last two minutes.
// Kept per day in localStorage, so the daily goal measures reading, not
// chapters merely opened.

import { useSyncExternalStore } from "react";

const PREFIX = "bw-minutes-";
const IDLE_AFTER = 2 * 60_000;
const listeners = new Set<() => void>();

export function today(now = Date.now()): string {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function secondsOn(day: string): number {
  try {
    return Number(localStorage.getItem(PREFIX + day)) || 0;
  } catch {
    return 0;
  }
}

function add(seconds: number) {
  const day = today();
  try {
    localStorage.setItem(PREFIX + day, String(secondsOn(day) + seconds));
  } catch {
    return;
  }
  for (const l of listeners) l();
}

/** Minutes read today, updating live. */
export function useMinutesToday(): number {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => Math.floor(secondsOn(today()) / 60),
    () => 0,
  );
}

/** Days in a row, ending today or yesterday, with at least `goal` minutes. */
export function goalStreak(goal: number, now = Date.now()): number {
  let streak = 0;
  const day = 86_400_000;
  let t = now;
  if (secondsOn(today(t)) < goal * 60) t -= day; // today isn't done yet; count from yesterday
  while (secondsOn(today(t)) >= goal * 60) {
    streak++;
    t -= day;
  }
  return streak;
}

/** Starts counting reading time. Returns a function that stops it. */
export function trackReading(): () => void {
  let last = Date.now();
  const touch = () => (last = Date.now());
  const events = ["scroll", "keydown", "pointerdown", "pointermove"] as const;
  for (const e of events) window.addEventListener(e, touch, { passive: true });
  const tick = setInterval(() => {
    if (document.visibilityState === "visible" && Date.now() - last < IDLE_AFTER) add(15);
  }, 15_000);
  return () => {
    clearInterval(tick);
    for (const e of events) window.removeEventListener(e, touch);
  };
}
