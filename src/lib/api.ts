import "server-only";
import { cacheLife } from "next/cache";

// Shapes returned by the Go API (apps/api/internal/store).

export type Book = {
  id: number;
  gutenbergId: number;
  title: string;
  authors: string[];
  subjects: string[];
  wordCount: number;
  chapterCount: number;
  importedAt: string;
};

export type ChapterInfo = {
  position: number;
  title: string;
  wordCount: number;
};

export type Block = {
  id: number;
  kind: "p" | "h" | "quote";
  text: string;
};

export type Chapter = ChapterInfo & {
  bookId: number;
  chapterCount: number;
  blocks: Block[];
};

const API_URL =
  process.env.API_URL ??
  (process.env.VERCEL ? "https://bookworm-reading-room-api.onrender.com" : "http://127.0.0.1:8080");

/**
 * Fetches JSON from the API. A 404 comes back as null rather than an error:
 * errors thrown inside "use cache" functions lose their class, so callers
 * could not tell "missing" apart from "broken".
 */
async function get<T>(path: string): Promise<T | null> {
  const res = await fetch(`${API_URL}${path}`, { headers: { Accept: "application/json" } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`API ${res.status} for ${path}`);
  return (await res.json()) as T;
}

/** Every imported book, newest first. Read fresh on each visit. */
export async function getBooks(): Promise<Book[]> {
  const res = await get<{ books: Book[] }>("/api/books");
  return res?.books ?? [];
}

/** One book and its table of contents. Imported books do not change. */
export async function getBook(id: number): Promise<{ book: Book; chapters: ChapterInfo[] } | null> {
  "use cache";
  cacheLife("hours");
  return get(`/api/books/${id}`);
}

/** One chapter's text. Book text never changes once imported. */
export async function getChapter(bookId: number, position: number): Promise<Chapter | null> {
  "use cache";
  cacheLife("days");
  return get(`/api/books/${bookId}/chapters/${position}`);
}

/** Reads a positive whole number from a route segment, or null. */
export function parseId(raw: string): number | null {
  if (!/^\d{1,9}$/.test(raw)) return null;
  const n = Number(raw);
  return n > 0 ? n : null;
}

export type SharedShelf = {
  displayName: string;
  updatedAt: string;
  shelves: { label: string; books: Book[] }[];
};

/** A bookcase someone shared by link, or null if the link no longer works. */
export async function getSharedShelf(token: string): Promise<SharedShelf | null> {
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) return null;
  return get<SharedShelf>(`/api/shelves/${token}`);
}
