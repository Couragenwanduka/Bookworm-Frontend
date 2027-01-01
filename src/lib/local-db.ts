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

class LocalDB extends Dexie {
  highlights!: EntityTable<Highlight, "id">;
  places!: EntityTable<Place, "bookId">;
  books!: EntityTable<BookLabel, "bookId">;

  constructor() {
    super("bookworm");
    this.version(1).stores({
      highlights: "id, [bookId+chapter], bookId, updatedAt",
      places: "bookId, updatedAt",
      books: "bookId",
    });
  }
}

export const db = new LocalDB();

function newId(): string {
  return crypto.randomUUID();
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
  return h;
}

export function updateHighlight(id: string, change: Partial<Pick<Highlight, "color" | "note">>) {
  return db.highlights.update(id, { ...change, updatedAt: Date.now() });
}

export function removeHighlight(id: string) {
  return db.highlights.delete(id);
}

export function savePlace(place: Omit<Place, "updatedAt">) {
  return db.places.put({ ...place, updatedAt: Date.now() });
}
