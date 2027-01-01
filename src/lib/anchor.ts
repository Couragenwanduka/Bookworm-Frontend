// Where a highlight sits in a chapter, and how to draw it.
//
// A highlight is anchored to paragraph blocks (stable ids from the importer)
// plus character offsets inside them, and it keeps the quoted text. If the
// offsets ever stop matching (say the importer improves and re-splits a
// paragraph), the quote is used to find the passage again.

export const COLORS = ["amber", "sky", "rose"] as const;
export type Color = (typeof COLORS)[number];

export type Anchor = {
  startBlock: number;
  startOffset: number;
  endBlock: number;
  endOffset: number;
  quote: string;
};

export type Highlight = Anchor & {
  id: string;
  bookId: number;
  chapter: number;
  color: Color;
  note: string;
  createdAt: number;
  updatedAt: number;
  /** Set when removed; kept so the removal can sync to other devices. */
  deletedAt?: number;
};

export type Span = { from: number; to: number; highlight: Highlight };

export type Segment = { text: string; highlight?: Highlight };

/**
 * The part of one block a highlight covers, or null. `order` lists the
 * chapter's block ids in reading order.
 */
export function spanIn(blockId: number, length: number, order: number[], h: Anchor): { from: number; to: number } | null {
  const at = order.indexOf(blockId);
  const start = order.indexOf(h.startBlock);
  const end = order.indexOf(h.endBlock);
  if (at < 0 || start < 0 || end < 0 || at < start || at > end) return null;
  const from = at === start ? h.startOffset : 0;
  const to = at === end ? h.endOffset : length;
  const clampedFrom = Math.max(0, Math.min(from, length));
  const clampedTo = Math.max(0, Math.min(to, length));
  return clampedTo > clampedFrom ? { from: clampedFrom, to: clampedTo } : null;
}

/**
 * Cuts a paragraph into plain and highlighted pieces. Where highlights
 * overlap, the one made later wins the colour.
 */
export function segments(text: string, spans: Span[]): Segment[] {
  if (spans.length === 0) return [{ text }];
  const cuts = new Set<number>([0, text.length]);
  for (const s of spans) {
    cuts.add(s.from);
    cuts.add(s.to);
  }
  const points = [...cuts].filter((n) => n >= 0 && n <= text.length).sort((a, b) => a - b);
  const byAge = [...spans].sort((a, b) => a.highlight.createdAt - b.highlight.createdAt);

  const out: Segment[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const from = points[i];
    const to = points[i + 1];
    if (to <= from) continue;
    let top: Highlight | undefined;
    for (const s of byAge) if (s.from <= from && s.to >= to) top = s.highlight;
    const last = out[out.length - 1];
    if (last && last.highlight === top) {
      last.text += text.slice(from, to);
    } else {
      out.push({ text: text.slice(from, to), highlight: top });
    }
  }
  return out;
}

/** The text an anchor covers, given each block's text by id. */
export function quoteOf(a: Omit<Anchor, "quote">, order: number[], text: Map<number, string>): string {
  const parts: string[] = [];
  for (const id of order) {
    const t = text.get(id) ?? "";
    const span = spanIn(id, t.length, order, { ...a, quote: "" });
    if (span) parts.push(t.slice(span.from, span.to));
  }
  return parts.join("\n");
}

/**
 * Checks an anchor against the chapter text. Returns it unchanged if the
 * quote still matches, a moved copy if the quote is found elsewhere in a
 * single block, or null if the passage is gone.
 */
export function reanchor<T extends Anchor>(a: T, order: number[], text: Map<number, string>): T | null {
  if (quoteOf(a, order, text) === a.quote) return a;
  if (a.quote.includes("\n")) return null;
  // Look in the original block first, then everywhere else.
  const ids = [a.startBlock, ...order.filter((id) => id !== a.startBlock)];
  for (const id of ids) {
    const t = text.get(id);
    if (!t) continue;
    const at = t.indexOf(a.quote);
    if (at >= 0) {
      return { ...a, startBlock: id, endBlock: id, startOffset: at, endOffset: at + a.quote.length };
    }
  }
  return null;
}
