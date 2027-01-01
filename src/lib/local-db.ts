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

  constructor() {
    super("bookworm");
    this.version(1).stores({
      highlights: "id, [bookId+chapter], bookId, updatedAt",
      places: "bookId, updatedAt",
      books: "bookId",
    });
    this.version(2).stores({ meta: "key" });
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
