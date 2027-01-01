"use client";

// The reader's own data, kept in the browser (IndexedDB) so it works without
// an account and offline. When accounts arrive this becomes the sync source.

import Dexie, { type EntityTable } from "dexie";
import type { Color, Highlight } from "./anchor";

/** Where the reader stopped in a book. */
export type Place = {
  bookId: number;
  bookTitle: string;
  chapter: number;
  chapterTitle: string;
  chapterCount: number;
  updatedAt: number;
};

/** A book's title, kept with highlights so the notebook can show it offline. */
export type BookLabel = { bookId: number; title: string; authors: string[] };

/** A book the reader put on their shelf to read later. */
export type Saved = { bookId: number; title: string; authors: string[]; addedAt: number };

/** One chapter opened on one day: the reading log. */
export type Read = { key: string; day: string; bookId: number; chapter: number; words: number; at: number };

/** The signed-in account, as last confirmed by the server. */
export type Account = { id: number; email: string; name: string };

/** Small key-value records: the account and sync bookkeeping. */
export type Meta =
  | { key: "account"; value: Account }
  | { key: "pushedAt"; value: number }
  | { key: "cursor"; value: string };

class LocalDB extends Dexie {
  highlights!: EntityTable<Highlight, "id">;
  places!: EntityTable<Place, "bookId">;
  books!: EntityTable<BookLabel, "bookId">;
  meta!: EntityTable<Meta, "key">;
  saved!: EntityTable<Saved, "bookId">;
  reads!: EntityTable<Read, "key">;

  constructor() {
    super("bookworm");
    this.version(1).stores({
      highlights: "id, [bookId+chapter], bookId, updatedAt",
      places: "bookId, updatedAt",
      books: "bookId",
    });
    this.version(2).stores({ meta: "key" });
    this.version(3).stores({ saved: "bookId, addedAt", reads: "key, day, bookId" });
  }
}

export const db = new LocalDB();

function newId(): string {
  return crypto.randomUUID();
}

let onChange: () => void = () => {};

/** Lets the sync agent hear about local edits. */
export function setChangeListener(fn: () => void) {
  onChange = fn;
}

export async function addHighlight(
  anchor: Pick<Highlight, "startBlock" | "startOffset" | "endBlock" | "endOffset" | "quote">,
  where: { bookId: number; chapter: number },
  color: Color,
  book: BookLabel,
): Promise<Highlight> {
  const now = Date.now();
  const h: Highlight = { ...anchor, ...where, id: newId(), color, note: "", createdAt: now, updatedAt: now };
  await db.transaction("rw", db.highlights, db.books, async () => {
    await db.highlights.add(h);
    await db.books.put(book);
  });
  onChange();
  return h;
}

export async function updateHighlight(id: string, change: Partial<Pick<Highlight, "color" | "note">>) {
  await db.highlights.update(id, { ...change, updatedAt: Date.now() });
  onChange();
}

/** Marks a highlight removed. The row stays as a tombstone until it syncs. */
export async function removeHighlight(id: string) {
  const now = Date.now();
  await db.highlights.update(id, { deletedAt: now, updatedAt: now });
  onChange();
}

export function live(h: Highlight): boolean {
  return h.deletedAt === undefined;
}

export function savePlace(place: Omit<Place, "updatedAt">) {
  return db.places.put({ ...place, updatedAt: Date.now() });
}

/** A local calendar day, like 2027-01-01. */
export function dayOf(t: number): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Notes that a chapter was opened today, once per chapter per day. */
export function logRead(bookId: number, chapter: number, words: number) {
  const now = Date.now();
  const day = dayOf(now);
  return db.reads.put({ key: `${day}:${bookId}:${chapter}`, day, bookId, chapter, words, at: now });
}

export function saveBook(book: Omit<Saved, "addedAt">) {
  return db.saved.put({ ...book, addedAt: Date.now() });
}

export function unsaveBook(bookId: number) {
  return db.saved.delete(bookId);
}

/** Everything personal on this device, for sign-out and account switches. */
export async function clearDevice() {
  await db.transaction("rw", [db.highlights, db.places, db.meta, db.saved, db.reads], async () => {
    await Promise.all([db.highlights.clear(), db.places.clear(), db.meta.clear(), db.saved.clear(), db.reads.clear()]);
  });
}
