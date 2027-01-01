"use client";

// Keeps this device's highlights and the account's highlights in step.
// Push first (so a delete here is not undone by the pull), then pull every
// change since the last cursor. Only one sync runs at a time.

import type { Highlight } from "./anchor";
import { type Account, type BookLabel, db } from "./local-db";
import { type WireHighlight, batches, fromWire, toApply, toPush, toWire } from "./sync-rules";

export type SyncState = "idle" | "syncing" | "offline" | "error";

let running: Promise<void> | null = null;
let again = false;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<(s: SyncState) => void>();
let state: SyncState = "idle";

function setState(s: SyncState) {
  state = s;
  for (const l of listeners) l(s);
}

export function onSyncState(fn: (s: SyncState) => void): () => void {
  listeners.add(fn);
  fn(state);
  return () => listeners.delete(fn);
}

class SignedOut extends Error {}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    credentials: "same-origin",
    headers: { Accept: "application/json", ...(init?.body ? { "Content-Type": "application/json" } : {}) },
  });
  if (res.status === 401) throw new SignedOut();
  if (!res.ok) throw new Error(`sync: ${res.status}`);
  return (await res.json()) as T;
}

async function signedInAccount(): Promise<Account | undefined> {
  const row = await db.meta.get("account");
  return row?.key === "account" ? row.value : undefined;
}

async function push() {
  const row = await db.meta.get("pushedAt");
  const pushedAt = row?.key === "pushedAt" ? row.value : 0;
  const started = Date.now();
  const pending = toPush(await db.highlights.toArray(), pushedAt);
  for (const batch of batches(pending)) {
    await api("/api/highlights", { method: "POST", body: JSON.stringify({ highlights: batch.map(toWire) }) });
  }
  await db.meta.put({ key: "pushedAt", value: started });
}

async function pull() {
  const row = await db.meta.get("cursor");
  let cursor = row?.key === "cursor" ? row.value : "";
  for (;;) {
    const page = await api<{ highlights: WireHighlight[]; cursor: string; more: boolean }>(
      `/api/highlights${cursor ? `?after=${encodeURIComponent(cursor)}` : ""}`,
    );
    const incoming = page.highlights.map(fromWire);
    await db.transaction("rw", db.highlights, db.meta, async () => {
      const local = new Map<string, Highlight>();
      for (const h of await db.highlights.bulkGet(incoming.map((h) => h.id))) if (h) local.set(h.id, h);
      await db.highlights.bulkPut(toApply(incoming, local));
      await db.meta.put({ key: "cursor", value: page.cursor });
    });
    cursor = page.cursor;
    if (!page.more) break;
  }
}

/** Highlights pulled from another device may be for books this one has not opened. */
async function fillBookLabels() {
  const have = new Set((await db.books.toArray()).map((b) => b.bookId));
  const need = [...new Set((await db.highlights.toArray()).map((h) => h.bookId))].filter((id) => !have.has(id));
  for (const id of need) {
    try {
      const { book } = await api<{ book: { id: number; title: string; authors: string[] } }>(`/api/books/${id}`);
      const label: BookLabel = { bookId: book.id, title: book.title, authors: book.authors };
      await db.books.put(label);
    } catch {
      // The notebook falls back to "A book"; try again on the next sync.
    }
  }
}

async function runOnce() {
  if (!(await signedInAccount())) return;
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    setState("offline");
    return;
  }
  setState("syncing");
  try {
    await push();
    await pull();
    await fillBookLabels();
    setState("idle");
  } catch (err) {
    if (err instanceof SignedOut) {
      // The session ended on the server; forget the account but keep the notes.
      await db.meta.bulkDelete(["account", "cursor"]);
      setState("idle");
      return;
    }
    setState(navigator.onLine ? "error" : "offline");
  }
}

/** Runs a sync now, or once more after the current one if one is running. */
export function syncNow(): Promise<void> {
  if (running) {
    again = true;
    return running;
  }
  running = (async () => {
    do {
      again = false;
      await runOnce();
    } while (again);
  })().finally(() => {
    running = null;
  });
  return running;
}

/** Syncs a moment after the last edit, so a burst of edits is one request. */
export function syncSoon(delay = 1500) {
  clearTimeout(timer);
  timer = setTimeout(() => void syncNow(), delay);
}

/**
 * Before signing out: send anything unsent, then clear this device's copy so
 * the next person on a shared computer does not see it.
 */
export async function pushAndForget() {
  clearTimeout(timer);
  await running;
  try {
    await push();
  } catch {
    // Signing out still goes ahead; unsent notes stay on this device.
    return false;
  }
  await db.transaction("rw", [db.highlights, db.places, db.meta], async () => {
    await db.highlights.clear();
    await db.places.clear();
    await db.meta.clear();
  });
  return true;
}
