// The rules for syncing highlights, kept free of IndexedDB and fetch so they
// can be tested on their own.

import type { Color, Highlight } from "./anchor";

/** A highlight as the Go API sends and receives it (times as ISO strings). */
export type WireHighlight = {
  id: string;
  bookId: number;
  chapter: number;
  startBlock: number;
  startOffset: number;
  endBlock: number;
  endOffset: number;
  quote: string;
  color: Color;
  note: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
  syncedAt?: string;
};

export function toWire(h: Highlight): WireHighlight {
  return {
    id: h.id,
    bookId: h.bookId,
    chapter: h.chapter,
    startBlock: h.startBlock,
    startOffset: h.startOffset,
    endBlock: h.endBlock,
    endOffset: h.endOffset,
    quote: h.quote,
    color: h.color,
    note: h.note,
    createdAt: new Date(h.createdAt).toISOString(),
    updatedAt: new Date(h.updatedAt).toISOString(),
    deletedAt: h.deletedAt === undefined ? null : new Date(h.deletedAt).toISOString(),
  };
}

export function fromWire(w: WireHighlight): Highlight {
  const h: Highlight = {
    id: w.id,
    bookId: w.bookId,
    chapter: w.chapter,
    startBlock: w.startBlock,
    startOffset: w.startOffset,
    endBlock: w.endBlock,
    endOffset: w.endOffset,
    quote: w.quote,
    color: w.color,
    note: w.note,
    createdAt: Date.parse(w.createdAt),
    updatedAt: Date.parse(w.updatedAt),
  };
  if (w.deletedAt) h.deletedAt = Date.parse(w.deletedAt);
  return h;
}

/** Local highlights the server has not seen: anything edited since the last push. */
export function toPush(all: Highlight[], pushedAt: number): Highlight[] {
  return all.filter((h) => h.updatedAt >= pushedAt);
}

/**
 * Which incoming highlights should replace what this device has. The newer
 * edit wins; on a tie the device keeps its own copy.
 */
export function toApply(incoming: Highlight[], local: Map<string, Highlight>): Highlight[] {
  return incoming.filter((h) => {
    const mine = local.get(h.id);
    return !mine || h.updatedAt > mine.updatedAt;
  });
}

/** Splits a list into batches the API accepts. */
export function batches<T>(items: T[], size = 500): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}
