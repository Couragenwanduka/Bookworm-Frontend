"use client";

import { useLiveQuery } from "dexie-react-hooks";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Highlight } from "@/lib/anchor";
import { type BookLabel, db, live } from "@/lib/local-db";
import { byline } from "@/lib/look";

type Group = { book: BookLabel; items: Highlight[] };

const TAB_COLORS = ["#FFC25E", "#A0C6D0", "#e59a8c", "#8fb79a", "#c9a0d0"];

function group(highlights: Highlight[], books: BookLabel[]): Group[] {
  const byId = new Map(books.map((b) => [b.bookId, b]));
  const groups = new Map<number, Group>();
  for (const h of highlights) {
    const book = byId.get(h.bookId) ?? { bookId: h.bookId, title: "A book", authors: [] };
    const g = groups.get(h.bookId) ?? { book, items: [] };
    g.items.push(h);
    groups.set(h.bookId, g);
  }
  return [...groups.values()]
    .map((g) => ({
      ...g,
      items: g.items.sort((a, b) => a.chapter - b.chapter || a.startBlock - b.startBlock || a.startOffset - b.startOffset),
    }))
    .sort((a, b) => Math.max(...b.items.map((h) => h.updatedAt)) - Math.max(...a.items.map((h) => h.updatedAt)));
}

/** Chapter titles for the books in the notebook, keyed "book:chapter". Offline, they stay missing. */
function useChapterTitles(bookIds: number[]): Record<string, string> {
  const [titles, setTitles] = useState<Record<string, string>>({});
  const asked = useRef(new Set<number>());
  const key = [...new Set(bookIds)].sort().join(",");
  useEffect(() => {
    for (const id of key ? key.split(",").map(Number) : []) {
      if (asked.current.has(id)) continue;
      asked.current.add(id);
      fetch(`/api/books/${id}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { chapters?: { position: number; title: string }[] } | null) => {
          if (!d?.chapters) return;
          const next: Record<string, string> = {};
          for (const c of d.chapters) next[`${id}:${c.position}`] = c.title;
          setTitles((t) => ({ ...t, ...next }));
        })
        .catch(() => asked.current.delete(id));
    }
  }, [key]);
  return titles;
}

const Notebook = () => {
  const data = useLiveQuery(async () => {
    const [highlights, books] = await Promise.all([db.highlights.filter(live).toArray(), db.books.toArray()]);
    return group(highlights, books);
  });
  const [only, setOnly] = useState<"all" | "notes">("all");
  const titles = useChapterTitles(data?.map((g) => g.book.bookId) ?? []);

  if (data === undefined) return <p className="text-sky">Opening your notebook…</p>;

  if (data.length === 0) {
    return (
      <div className="journal">
        <div className="journal-page text-center py-16">
          <p className="font-serif text-2xl text-ink">Your notebook is empty for now.</p>
          <p className="mt-3 text-[#5b4a33]">Select a line while you read to highlight it or write a note. It will land here.</p>
          <Link href="/shelf" className="inline-block mt-6 rounded-xl bg-ink text-cream font-medium px-5 py-3">
            Pick a book
          </Link>
        </div>
      </div>
    );
  }

  const total = data.reduce((n, g) => n + g.items.length, 0);
  const notes = data.reduce((n, g) => n + g.items.filter((h) => h.note).length, 0);

  return (
    <div className="journal">
      <nav className="journal-tabs" aria-label="Books in your notebook">
        {data.map((g, i) => (
          <a key={g.book.bookId} href={`#book-${g.book.bookId}`} style={{ background: TAB_COLORS[i % TAB_COLORS.length] }}>
            {g.book.title}
          </a>
        ))}
      </nav>

      <div className="journal-page">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
          <p className="text-[#5b4a33] text-sm">
            {total} {total === 1 ? "highlight" : "highlights"} · {notes} {notes === 1 ? "note" : "notes"}
          </p>
          <span className="flex-1" />
          <div className="flex gap-1 text-sm" role="group" aria-label="Show">
            {(["all", "notes"] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={only === v}
                onClick={() => setOnly(v)}
                className={`rounded-full px-3 py-1 border ${only === v ? "bg-ink text-cream border-ink" : "border-line text-ink"}`}
              >
                {v === "all" ? "Everything" : "Only notes"}
              </button>
            ))}
          </div>
        </div>

        {data.map((g) => {
          const items = only === "notes" ? g.items.filter((h) => h.note) : g.items;
          if (items.length === 0) return null;
          return (
            <section key={g.book.bookId} id={`book-${g.book.bookId}`} className="mt-10 scroll-mt-24">
              <h2 className="font-serif text-2xl font-semibold text-ink">{g.book.title}</h2>
              <p className="text-sm text-[#5b4a33]">{byline(g.book.authors)}</p>
              <ul className="mt-4 grid gap-5">
                {items.map((h) => (
                  <li key={h.id}>
                    <Link href={`/books/${h.bookId}/read/${h.chapter}#b${h.startBlock}`} className="block group">
                      <p className={`font-serif text-[17px] leading-relaxed text-ink quote-${h.color}`}>“{h.quote}”</p>
                      {h.note && <p className="mt-1.5 pl-4 border-l-2 border-amber text-[15px] text-ink whitespace-pre-wrap">{h.note}</p>}
                      <p className="mt-1 text-xs text-[#8a7658] group-hover:underline">
                        {titles[`${h.bookId}:${h.chapter}`] ?? `Section ${h.chapter}`} · open in the book
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
};

/** Says where the notes live: this device only, or the account. */
export const NotebookFootnote = () => {
  const row = useLiveQuery(() => db.meta.get("account"));
  if (row?.key === "account") {
    return <p className="text-sm text-sky/80 mt-6">Saved to your account and synced across your devices.</p>;
  }
  return (
    <p className="text-sm text-sky/80 mt-6">
      Saved on this device only.{" "}
      <Link href="/signup" className="text-amber underline">
        Create an account
      </Link>{" "}
      to keep them everywhere.
    </p>
  );
};

export default Notebook;
