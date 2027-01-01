"use client";

// Messages between the reader's parts. The pager owns where the reader is in
// paged layout; other parts ask it to show an element or report progress.

export type Progress = { done: number; page: number; total: number };

/** Brings an element into view: turns to its page, or scrolls to it. */
export function reveal(el: Element) {
  if (document.querySelector(".pager-flow")) {
    window.dispatchEvent(new CustomEvent("reader:reveal", { detail: el }));
    return;
  }
  el.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}

export function reportProgress(p: Progress) {
  window.dispatchEvent(new CustomEvent<Progress>("reader:progress", { detail: p }));
}

export function toggleChrome() {
  window.dispatchEvent(new Event("reader:toggle-chrome"));
}

/** Page number for a fraction of a book-sized chapter, clamped. */
export function pageAt(offsetLeft: number, step: number, total: number): number {
  if (step <= 0) return 0;
  return Math.min(Math.max(0, total - 1), Math.max(0, Math.floor((offsetLeft + 2) / step)));
}

/** How many pages a column flow holds. */
export function pageCount(scrollWidth: number, step: number, gap: number): number {
  if (step <= 0) return 1;
  return Math.max(1, Math.round((scrollWidth + gap) / step));
}
