"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { type KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { COLORS, type Color, type Highlight, quoteOf, reanchor, segments, spanIn } from "@/lib/anchor";
import { openCompanion } from "@/lib/companion";
import { addHighlight, db, live, logRead, removeHighlight, savePlace, updateHighlight } from "@/lib/local-db";

export type TextBlock = { id: number; kind: "p" | "h" | "quote"; text: string; first?: boolean };

type Props = {
  book: { id: number; title: string; authors: string[] };
  chapter: { position: number; title: string; chapterCount: number };
  blocks: TextBlock[];
};

type Draft = { anchor: Omit<Highlight, "id" | "bookId" | "chapter" | "color" | "note" | "createdAt" | "updatedAt">; x: number; y: number };

const COLOR_LABEL: Record<Color, string> = { amber: "Amber", sky: "Blue", rose: "Rose" };

/** Character offset of (node, offset) from the start of a block element. */
function offsetIn(block: Element, node: Node, offset: number): number {
  const r = document.createRange();
  r.selectNodeContents(block);
  r.setEnd(node, offset);
  return r.toString().length;
}

function blockOf(node: Node | null): HTMLElement | null {
  const el = node instanceof Element ? node : node?.parentElement;
  return (el?.closest("[data-block]") as HTMLElement | null) ?? null;
}

const ChapterText = ({ book, chapter, blocks }: Props) => {
  const root = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [noteText, setNoteText] = useState("");

  const order = useMemo(() => blocks.map((b) => b.id), [blocks]);
  const textById = useMemo(() => new Map(blocks.map((b) => [b.id, b.text])), [blocks]);

  const stored = useLiveQuery(
    () => db.highlights.where("[bookId+chapter]").equals([book.id, chapter.position]).filter(live).toArray(),
    [book.id, chapter.position],
  );

  // Re-check every highlight against the text; lost ones are listed apart.
  const { placed, lost } = useMemo(() => {
    const placed: Highlight[] = [];
    const lost: Highlight[] = [];
    for (const h of stored ?? []) {
      const found = reanchor(h, order, textById);
      if (found) placed.push(found);
      else lost.push(h);
    }
    return { placed, lost };
  }, [stored, order, textById]);

  const open = placed.find((h) => h.id === openId) ?? null;
  const words = useMemo(() => blocks.reduce((n, b) => n + b.text.split(/\s+/).filter(Boolean).length, 0), [blocks]);

  useEffect(() => {
    void savePlace({
      bookId: book.id,
      bookTitle: book.title,
      chapter: chapter.position,
      chapterTitle: chapter.title,
      chapterCount: chapter.chapterCount,
    });
    void logRead(book.id, chapter.position, words);
  }, [book.id, book.title, chapter.position, chapter.title, chapter.chapterCount, words]);

  const readSelection = useCallback(() => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0 || !root.current) {
      setDraft(null);
      return;
    }
    const range = sel.getRangeAt(0);
    if (!root.current.contains(range.commonAncestorContainer)) return;
    const startEl = blockOf(range.startContainer);
    const endEl = blockOf(range.endContainer);
    if (!startEl || !endEl) return;
    const startBlock = Number(startEl.dataset.block);
    const endBlock = Number(endEl.dataset.block);
    let startOffset = offsetIn(startEl, range.startContainer, range.startOffset);
    let endOffset = offsetIn(endEl, range.endContainer, range.endOffset);

    // Trim spaces at either end so highlights hug the words.
    const startText = textById.get(startBlock) ?? "";
    const endText = textById.get(endBlock) ?? "";
    while (startOffset < startText.length && /\s/.test(startText[startOffset])) startOffset++;
    while (endOffset > 0 && /\s/.test(endText[endOffset - 1])) endOffset--;

    const a = { startBlock, startOffset, endBlock, endOffset };
    const quote = quoteOf(a, order, textById);
    if (!quote.trim()) {
      setDraft(null);
      return;
    }
    const rect = range.getBoundingClientRect();
    setOpenId(null);
    setDraft({ anchor: { ...a, quote }, x: rect.left + rect.width / 2, y: rect.top });
  }, [order, textById]);

  // Hide the toolbar when the selection goes away (click elsewhere, scroll).
  useEffect(() => {
    const clear = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) setDraft(null);
    };
    const onScroll = () => setDraft(null);
    document.addEventListener("selectionchange", clear);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      document.removeEventListener("selectionchange", clear);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const create = async (color: Color, withNote: boolean) => {
    if (!draft) return;
    const h = await addHighlight(
      draft.anchor,
      { bookId: book.id, chapter: chapter.position },
      color,
      { bookId: book.id, title: book.title, authors: book.authors },
    );
    window.getSelection()?.removeAllRanges();
    setDraft(null);
    if (withNote) {
      setNoteText("");
      setOpenId(h.id);
    }
  };

  const openHighlight = (h: Highlight) => {
    setDraft(null);
    setNoteText(h.note);
    setOpenId(h.id);
  };

  const onMarkKey = (e: KeyboardEvent, h: Highlight) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openHighlight(h);
    }
  };

  const renderText = (b: TextBlock) => {
    const spans = placed.flatMap((h) => {
      const s = spanIn(b.id, b.text.length, order, h);
      return s ? [{ ...s, highlight: h }] : [];
    });
    return segments(b.text, spans).map((seg, i) =>
      seg.highlight ? (
        <mark
          key={i}
          className={`hl hl-${seg.highlight.color}${seg.highlight.note ? " has-note" : ""}`}
          tabIndex={0}
          role="button"
          aria-label={seg.highlight.note ? `Highlight with note: ${seg.highlight.note}` : "Highlight"}
          onClick={() => openHighlight(seg.highlight!)}
          onKeyDown={(e) => onMarkKey(e, seg.highlight!)}
        >
          {seg.text}
        </mark>
      ) : (
        <span key={i}>{seg.text}</span>
      ),
    );
  };

  const withNotes = placed.filter((h) => h.note.trim()).sort((a, b) => order.indexOf(a.startBlock) - order.indexOf(b.startBlock));

  return (
    <>
      <div ref={root} className="prose-book" onMouseUp={readSelection} onKeyUp={readSelection} onTouchEnd={readSelection}>
        {blocks.map((b) => {
          if (b.kind === "h")
            return (
              <h3 key={b.id} id={`b${b.id}`} data-block={b.id}>
                {renderText(b)}
              </h3>
            );
          if (b.kind === "quote")
            return (
              <blockquote key={b.id}>
                <p id={`b${b.id}`} data-block={b.id}>
                  {renderText(b)}
                </p>
              </blockquote>
            );
          return (
            <p key={b.id} id={`b${b.id}`} data-block={b.id} className={b.first ? "first" : undefined}>
              {renderText(b)}
            </p>
          );
        })}
      </div>

      {(withNotes.length > 0 || lost.length > 0) && (
        <section className="mt-12 font-sans" aria-label="Your notes in this chapter">
          <h2 className="text-xs uppercase tracking-[0.2em] text-amber-ink mb-3">Your notes in this chapter</h2>
          <ul className="grid gap-4">
            {withNotes.map((h) => (
              <li key={h.id} className="index-card">
                <button type="button" className="text-left w-full" onClick={() => openHighlight(h)}>
                  <p className="font-serif italic text-[15px] text-[#5b4a33] line-clamp-3">“{h.quote}”</p>
                  <p className="mt-2 text-[15px] text-ink whitespace-pre-wrap">{h.note}</p>
                </button>
              </li>
            ))}
            {lost.map((h) => (
              <li key={h.id} className="index-card opacity-80">
                <p className="text-sm text-ink">We could not find this passage in the chapter any more.</p>
                <p className="font-serif italic text-[15px] text-[#5b4a33] mt-1">“{h.quote}”</p>
                {h.note && <p className="mt-1 text-[15px] whitespace-pre-wrap">{h.note}</p>}
                <button type="button" className="mt-2 text-sm text-amber-ink underline" onClick={() => removeHighlight(h.id)}>
                  Remove it
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {draft && (
        <div
          className="hl-toolbar"
          role="toolbar"
          aria-label="Highlight the selected text"
          style={{ left: draft.x, top: Math.max(8, draft.y - 52) }}
          onMouseDown={(e) => e.preventDefault()}
        >
          {COLORS.map((c) => (
            <button key={c} type="button" className={`dot dot-${c}`} aria-label={`Highlight in ${COLOR_LABEL[c]}`} onClick={() => create(c, false)} />
          ))}
          <span className="sep" aria-hidden />
          <button type="button" onClick={() => create("amber", true)}>
            Note
          </button>
          <button
            type="button"
            onClick={() => {
              openCompanion(draft.anchor.quote.slice(0, 2000));
              setDraft(null);
            }}
          >
            Ask
          </button>
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard?.writeText(draft.anchor.quote);
              setDraft(null);
            }}
          >
            Copy
          </button>
        </div>
      )}

      {open && (
        <div className="note-card" role="dialog" aria-label="Your highlight">
          <p className="font-serif italic text-[15px] text-[#5b4a33] line-clamp-4">“{open.quote}”</p>
          <div className="flex gap-2 mt-3" role="radiogroup" aria-label="Colour">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={open.color === c}
                aria-label={COLOR_LABEL[c]}
                className={`dot dot-${c}${open.color === c ? " on" : ""}`}
                onClick={() => updateHighlight(open.id, { color: c })}
              />
            ))}
          </div>
          <label className="block mt-3 text-xs uppercase tracking-[0.15em] text-amber-ink" htmlFor="note-text">
            Your note
          </label>
          <textarea
            id="note-text"
            className="mt-1 w-full min-h-24 rounded-lg border border-line bg-white/70 p-2.5 text-[15px] text-ink focus:outline-none focus:ring-2 focus:ring-amber"
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="What did this make you think?"
            autoFocus
          />
          <div className="flex items-center gap-2 mt-3">
            <button
              type="button"
              className="rounded-lg bg-ink text-cream px-4 py-2 text-sm font-medium"
              onClick={async () => {
                await updateHighlight(open.id, { note: noteText.trim() });
                setOpenId(null);
              }}
            >
              Save note
            </button>
            <button type="button" className="px-3 py-2 text-sm text-ink" onClick={() => setOpenId(null)}>
              Close
            </button>
            <span className="flex-1" />
            <button
              type="button"
              className="px-3 py-2 text-sm text-[#a33a2c] hover:underline"
              onClick={async () => {
                await removeHighlight(open.id);
                setOpenId(null);
              }}
            >
              Remove highlight
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default ChapterText;
