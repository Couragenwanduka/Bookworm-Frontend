"use client";

import { useSyncExternalStore } from "react";

export type Cite = { chapter: number; chapterTitle: string; block: number; quote: string };
export type Part = { text: string; cites?: Cite[] };
export type Answer = { parts: Part[]; model: string };

export type CompanionResult =
  | { ok: true; answer: Answer; remaining: number; covers: string }
  | { ok: false; message: string; signedOut?: boolean };

type Body = { kind: "recap" } | { kind: "ask"; question: string; passage?: string };

export async function askCompanion(bookId: number, chapter: number, body: Body): Promise<CompanionResult> {
  let res: Response;
  try {
    res = await fetch(`/api/books/${bookId}/companion`, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ ...body, chapter }),
    });
  } catch {
    return { ok: false, message: "We could not reach Bookworm. Check your connection and try again." };
  }
  const data = (await res.json().catch(() => ({}))) as Partial<{ answer: Answer; remaining: number; covers: string; error: string }>;
  if (res.status === 401) return { ok: false, signedOut: true, message: "Sign in to use the reading companion." };
  if (!res.ok || !data.answer) {
    return { ok: false, message: data.error ?? "The companion is not available right now. Try again in a moment." };
  }
  return { ok: true, answer: data.answer, remaining: data.remaining ?? 0, covers: data.covers ?? "" };
}

export async function getAllowance(): Promise<{ remaining: number; allowance: number } | null> {
  try {
    const res = await fetch("/api/companion", { credentials: "same-origin" });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

// Whether the panel is open, and a passage to ask about. Shared by the
// reader's header button, the highlight toolbar and the panel itself.
type PanelState = { open: boolean; passage: string; nonce: number };
let panel: PanelState = { open: false, passage: "", nonce: 0 };
const listeners = new Set<() => void>();

function set(next: PanelState) {
  panel = next;
  for (const l of listeners) l();
}

export function openCompanion(passage = "") {
  set({ open: true, passage, nonce: panel.nonce + 1 });
}

export function closeCompanion() {
  set({ ...panel, open: false });
}

const SERVER: PanelState = { open: false, passage: "", nonce: 0 };

export function useCompanionPanel(): PanelState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => panel,
    () => SERVER,
  );
}
