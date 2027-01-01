"use client";

// The parts of the book page that depend on this device: where the reader left
// off, which chapters they have opened, and the long contents folded away.

import { useLiveQuery } from "dexie-react-hooks";
import Link from "next/link";
import { useState } from "react";
import type { ChapterInfo } from "@/lib/api";
import { db } from "@/lib/local-db";
import { readingMinutes } from "@/lib/look";
import Icon from "./icons";
import SaveButton from "./save-button";

type BookRef = { id: number; title: string; authors: string[] };

/** Start or continue, plus the shelf button, with progress when there is some. */
export const BookActions = ({ book, start, total }: { book: BookRef; start?: number; total: number }) => {
  const place = useLiveQuery(() => db.places.get(book.id), [book.id]);
  const progress = place ? Math.round((place.chapter / Math.max(place.chapterCount, 1)) * 100) : 0;
  return (
    <div className="mt-7 w-full">
      <div className="flex flex-wrap justify-center md:justify-start gap-3">
        {place ? (
          <Link href={`/books/${book.id}/read/${place.chapter}`} className="btn-amber">
            <Icon name="book-open" size={18} />
            Continue reading
          </Link>
        ) : (
          start !== undefined && (
            <Link href={`/books/${book.id}/read/${start}`} className="btn-amber">
              <Icon name="book-open" size={18} />
              Start reading
            </Link>
          )
        )}
        <SaveButton book={book} />
      </div>
      {place && (
        <div className="mt-5 max-w-md mx-auto md:mx-0 text-left">
          <div className="flex justify-between text-sm text-sky">
            <span className="truncate">
              Up to {place.chapterTitle.replace(/\.$/, "")} · {place.chapter} of {total}
            </span>
            <span className="tabular-nums">{progress}%</span>
          </div>
          <div className="mt-2 h-1.5 rounded-full bg-white/10">
            <div className="h-full rounded-full bg-amber" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}
    </div>
  );
};

const FOLD = 12;

/** The contents, with chapters read on this device ticked and the current one marked. */
export const ChapterList = ({ bookId, chapters }: { bookId: number; chapters: ChapterInfo[] }) => {
  const [open, setOpen] = useState(false);
  const place = useLiveQuery(() => db.places.get(bookId), [bookId]);
  const read = useLiveQuery(async () => new Set((await db.reads.where("bookId").equals(bookId).toArray()).map((r) => r.chapter)), [bookId]);
  const shown = open ? chapters : chapters.slice(0, FOLD);
  return (
    <div className="paper-card overflow-hidden">
      <ol>
        {shown.map((c) => {
          const here = place?.chapter === c.position;
          const done = read?.has(c.position) && !here;
          return (
            <li key={c.position} className="border-b border-line last:border-b-0">
              <Link
                href={`/books/${bookId}/read/${c.position}`}
                className={`group flex items-center gap-4 px-5 py-3.5 hover:bg-amber/10 ${here ? "bg-amber/15" : ""}`}
              >
                <span
                  className={`grid place-items-center w-7 h-7 shrink-0 rounded-full text-xs tabular-nums ${
                    done ? "bg-amber text-ink" : here ? "bg-ink text-cream" : "bg-line/70 text-muted"
                  }`}
                >
                  {done ? <Icon name="check" size={14} /> : c.position}
                </span>
                <span className="flex-1 min-w-0 font-serif text-[17px] truncate group-hover:text-amber-ink">{chapterName(c.title)}</span>
                {here && <span className="text-xs uppercase tracking-[0.15em] text-amber-ink">You’re here</span>}
                <span className="text-sm text-muted tabular-nums whitespace-nowrap">{readingMinutes(c.wordCount)} min</span>
              </Link>
            </li>
          );
        })}
      </ol>
      {chapters.length > FOLD && (
        <button type="button" onClick={() => setOpen(!open)} className="w-full flex items-center justify-center gap-2 py-3.5 text-sm font-medium text-amber-ink bg-amber/5 hover:bg-amber/10 border-t border-line">
          {open ? "Show fewer" : `Show all ${chapters.length} chapters`}
          <Icon name="chevron-right" size={16} className={open ? "-rotate-90" : "rotate-90"} />
        </button>
      )}
    </div>
  );
};

/** "THE PREFACE" reads as "The Preface"; titles already in mixed case stay. */
function chapterName(title: string): string {
  if (title !== title.toUpperCase()) return title;
  return title.toLowerCase().replace(/(^|[\s.“"(-])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase());
}
