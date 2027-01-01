"use client";

import { useLiveQuery } from "dexie-react-hooks";
import Link from "next/link";
import { useState } from "react";
import type { Book } from "@/lib/api";
import { type Place, db, live, unsaveBook } from "@/lib/local-db";
import { byline, lookFor } from "@/lib/look";
import { matches } from "@/lib/rooms";
import Cover from "./cover";
import Icon from "./icons";
import ShareShelf from "./share-shelf";
import { ShelfSkeleton } from "./loading";

type Row = { book: Book; place?: Place };

const MyShelf = ({ books }: { books: Book[] }) => {
  const places = useLiveQuery(() => db.places.toArray());
  const saved = useLiveQuery(() =>
    db.saved.orderBy("addedAt").reverse().toArray(),
  );
  const highlights = useLiveQuery(() => db.highlights.filter(live).toArray());
  const [q, setQ] = useState("");
  const [pickedId, setPickedId] = useState<number | null>(null);

  if (places === undefined || saved === undefined)
    return <ShelfSkeleton />;

  const byId = new Map(books.map((b) => [b.id, b]));
  const placeOf = new Map(places.map((p) => [p.bookId, p]));
  const rows = (ids: number[]): Row[] =>
    ids
      .map((id) => byId.get(id))
      .filter((b): b is Book => !!b && (!q.trim() || matches(b, q)))
      .map((book) => ({ book, place: placeOf.get(book.id) }));

  const byRecent = [...places].sort((a, b) => b.updatedAt - a.updatedAt);
  const finished = byRecent
    .filter((p) => p.chapter >= p.chapterCount)
    .map((p) => p.bookId);
  const reading = byRecent
    .filter((p) => p.chapter < p.chapterCount)
    .map((p) => p.bookId);
  const later = saved.map((s) => s.bookId).filter((id) => !placeOf.has(id));
  const shelves = [
    { label: "Reading now", rows: rows(reading) },
    { label: "Want to read", rows: rows(later) },
    { label: "Finished", rows: rows(finished) },
  ];
  const total = new Set([...reading, ...later, ...finished]).size;
  const all = shelves.flatMap((s) => s.rows);
  const picked = all.find((r) => r.book.id === pickedId) ?? all[0];
  const kept = picked
    ? (highlights ?? []).filter((h) => h.bookId === picked.book.id)
    : [];

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold">
            My shelf
          </h1>
          <p className="text-muted mt-1">
            {total === 0
              ? "Nothing here yet"
              : `${total} ${total === 1 ? "book" : "books"} on 3 shelves · choose a spine to pull it out`}
          </p>
        </div>
        {total > 0 && (
          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            <ShareShelf
              shelves={[
                { label: "Reading now", bookIds: reading },
                { label: "Want to read", bookIds: later },
                { label: "Finished", bookIds: finished },
              ].filter((s) => s.bookIds.length > 0)}
            />
            <label className="shell-search !max-w-xs w-full sm:w-auto">
              <Icon name="search" size={18} />
              <span className="sr-only">Find a book on your shelf</span>
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Find a book on your shelf"
              />
            </label>
          </div>
        )}
      </div>

      {total === 0 ? (
        <div className="paper-card mt-6 p-8 text-center">
          <Icon name="bookcase" size={40} className="mx-auto text-amber-ink" />
          <p className="font-serif text-xl font-semibold mt-3">
            Your bookcase is waiting for its first book.
          </p>
          <p className="text-muted mt-1">
            Start reading anything, or add a book to “Want to read” from its
            page.
          </p>
          <Link
            href="/stacks"
            className="inline-block mt-5 rounded-xl bg-ink text-cream font-medium px-5 py-3"
          >
            Browse the stacks
          </Link>
        </div>
      ) : (
        <div className="grid xl:grid-cols-[minmax(0,1fr)_300px] gap-6 mt-6 items-start">
          <div className="case rounded-lg">
            {shelves.map((s) => (
              <div key={s.label} className="relative">
                <div className="bay">
                  <div className="flex items-end gap-1.5 min-h-[220px] overflow-x-auto pt-6 px-2">
                    {s.rows.length === 0 ? (
                      <p className="self-center mx-auto text-sm text-sky/60">
                        {q ? "No match on this shelf" : "Empty for now"}
                      </p>
                    ) : (
                      s.rows.map(({ book }) => {
                        const look = lookFor(book.id, book.wordCount);
                        const long = book.title.length > 20;
                        return (
                          <button
                            key={book.id}
                            type="button"
                            onClick={() => setPickedId(book.id)}
                            aria-pressed={picked?.book.id === book.id}
                            aria-label={`${book.title} by ${byline(book.authors)}`}
                            className={`spine${picked?.book.id === book.id ? " picked" : ""}`}
                            style={{
                              background: look.background,
                              color: look.color,
                              height: look.height - 20,
                              width: long
                                ? Math.max(look.width, 58)
                                : look.width,
                            }}
                          >
                            <span
                              className={long ? "title wrap" : "title"}
                              style={{ fontSize: long ? 12 : 13 }}
                            >
                              {book.title}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
                <div className="plank" />
                <span className="plank-label">{s.label}</span>
              </div>
            ))}
            <div className="h-5" />
          </div>

          {picked && (
            <aside className="paper-card p-5 xl:sticky xl:top-6">
              <p className="label">Pulled from the shelf</p>
              <div className="flex flex-col sm:flex-row xl:flex-col items-center sm:items-start xl:items-center gap-4 mt-4">
                <Cover book={picked.book} width={170} height={250} />
                <div className="min-w-0 w-full">
                  <p className="font-serif text-lg font-semibold leading-tight">
                    {picked.book.title}
                  </p>
                  <p className="text-sm text-muted mt-1">
                    {byline(picked.book.authors)}
                  </p>
                  <p className="text-xs text-muted mt-1">
                    {picked.book.chapterCount} chapters
                  </p>
                </div>
              </div>
              {picked.place && (
                <div className="flex items-center gap-3 mt-4">
                  <div className="flex-1 h-1.5 rounded-full bg-line">
                    <div
                      className="h-full rounded-full bg-amber"
                      style={{
                        width: `${Math.round((picked.place.chapter / picked.place.chapterCount) * 100)}%`,
                      }}
                    />
                  </div>
                  <span className="text-xs text-muted tabular-nums">
                    {Math.round(
                      (picked.place.chapter / picked.place.chapterCount) * 100,
                    )}
                    %
                  </span>
                </div>
              )}
              <p className="text-sm mt-3">
                {picked.place
                  ? `Bookmarked at ${picked.place.chapterTitle}.`
                  : "Not started yet."}{" "}
                {kept.length > 0 &&
                  `${kept.length} ${kept.length === 1 ? "line" : "lines"} kept, ${kept.filter((h) => h.note).length} with notes.`}
              </p>
              <div className="flex gap-2 mt-4">
                <Link
                  href={
                    picked.place
                      ? `/books/${picked.book.id}/read/${picked.place.chapter}`
                      : `/books/${picked.book.id}`
                  }
                  className="flex-1 text-center rounded-xl bg-amber text-ink font-medium px-4 py-2.5"
                >
                  {picked.place ? "Keep reading" : "Start reading"}
                </Link>
                {!picked.place && (
                  <button
                    type="button"
                    onClick={() => void unsaveBook(picked.book.id)}
                    className="rounded-xl border border-line px-3 text-sm hover:bg-amber-soft"
                    aria-label={`Take ${picked.book.title} off your shelf`}
                  >
                    <Icon name="close" size={18} />
                  </button>
                )}
              </div>
            </aside>
          )}
        </div>
      )}
      <p className="text-xs text-muted mt-6">
        Your shelf is kept on this device.
      </p>
    </>
  );
};

export default MyShelf;
