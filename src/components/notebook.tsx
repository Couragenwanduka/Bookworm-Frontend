"use client";

import { useLiveQuery } from "dexie-react-hooks";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Highlight } from "@/lib/anchor";
import { type BookLabel, db, live } from "@/lib/local-db";
import { byline } from "@/lib/look";
import { toMarkdown } from "@/lib/notebook-export";
import Icon from "./icons";
import { NotebookSkeleton } from "./loading";

type Group = { book: BookLabel; items: Highlight[] };
type Filter = "all" | "lines" | "notes";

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

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const Notebook = () => {
  const data = useLiveQuery(async () => {
    const [highlights, books] = await Promise.all([db.highlights.filter(live).toArray(), db.books.toArray()]);
    return group(highlights, books);
  });
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [bookId, setBookId] = useState<number | null>(null);
  const titles = useChapterTitles(data?.map((g) => g.book.bookId) ?? []);

  if (data === undefined) return <NotebookSkeleton />;

  const total = data.reduce((n, g) => n + g.items.length, 0);
  const notes = data.reduce((n, g) => n + g.items.filter((h) => h.note).length, 0);
  const chapterOf = (h: Highlight) => titles[`${h.bookId}:${h.chapter}`] ?? `Section ${h.chapter}`;

  const exportAll = () => {
    const blob = new Blob([toMarkdown(data, chapterOf)], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "bookworm-notebook.md";
    a.click();
    URL.revokeObjectURL(url);
  };

  const header = (
    <div className="flex flex-wrap items-end gap-4">
      <div className="flex-1 min-w-60">
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold">My notebook</h1>
        <p className="text-muted mt-1">
          {total === 0
            ? "Nothing kept yet"
            : `${plural(total, "line")} kept, ${notes} with notes, across ${plural(data.length, "book")}`}
        </p>
      </div>
      {total > 0 && (
        <>
          <label className="shell-search !max-w-xs w-full sm:w-auto">
            <Icon name="search" size={18} />
            <span className="sr-only">Search your notebook</span>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your notebook" />
          </label>
          <button type="button" onClick={exportAll} className="inline-flex items-center gap-2 rounded-xl border border-line bg-card px-4 py-2.5 text-sm hover:bg-amber-soft">
            <Icon name="download" size={18} />
            Export as Markdown
          </button>
        </>
      )}
    </div>
  );

  if (data.length === 0) {
    return (
      <>
        {header}
        <div className="journal-spread mt-6">
          <div className="spread-page text-center !py-16 lg:col-span-2">
            <Icon name="quill" size={36} className="mx-auto text-amber-ink" />
            <p className="font-serif text-2xl mt-3">Your notebook is empty for now.</p>
            <p className="mt-2 text-[#5b4a33]">Select a line while you read to highlight it or write a note. It will land here.</p>
            <Link href="/stacks" className="inline-block mt-6 rounded-xl bg-ink text-cream font-medium px-5 py-3">
              Pick a book
            </Link>
          </div>
        </div>
      </>
    );
  }

  const needle = q.trim().toLowerCase();
  const shownGroups = needle
    ? data
        .map((g) => ({ ...g, items: g.items.filter((h) => `${h.quote} ${h.note}`.toLowerCase().includes(needle)) }))
        .filter((g) => g.items.length)
    : data;
  const current = shownGroups.find((g) => g.book.bookId === bookId) ?? shownGroups[0];
  const items = (current?.items ?? []).filter((h) => (filter === "lines" ? !h.note : filter === "notes" ? !!h.note : true));
  const half = Math.ceil(items.length / 2);
  const pages = [items.slice(0, half), items.slice(half)];

  const entry = (h: Highlight) => (
    <li key={h.id}>
      <Link href={`/books/${h.bookId}/read/${h.chapter}#b${h.startBlock}`} className="block group">
        <p className="text-xs text-muted">{chapterOf(h)}</p>
        <p className={`font-serif italic text-[16.5px] leading-[32px] mt-1 quote-${h.color}`}>“{h.quote}”</p>
        {h.note && (
          <p className="flex gap-2 text-[15px] leading-[32px]">
            <Icon name="quill" size={16} className="mt-2 shrink-0 text-amber-ink" />
            <span className="whitespace-pre-wrap">{h.note}</span>
          </p>
        )}
      </Link>
    </li>
  );

  return (
    <>
      {header}
      {!current ? (
        <p className="mt-8 text-muted">Nothing in your notebook matches “{q}”.</p>
      ) : (
        <div className="journal-spread mt-6">
          <nav className="spread-tabs" aria-label="Books in your notebook">
            {shownGroups.map((g, i) => (
              <button
                key={g.book.bookId}
                type="button"
                aria-pressed={g === current}
                onClick={() => setBookId(g.book.bookId)}
                className={g === current ? "on" : undefined}
                style={{ background: TAB_COLORS[i % TAB_COLORS.length] }}
              >
                {g.book.title}
              </button>
            ))}
          </nav>
          <div className="spread-page">
            <p className="label !text-amber-ink">
              {current.book.title} · {byline(current.book.authors)}
            </p>
            <h2 className="font-serif text-2xl font-semibold leading-[32px] mt-1">
              {plural(current.items.length, "line")} kept, {current.items.filter((h) => h.note).length} with notes
            </h2>
            <ul className="mt-6 space-y-6">{pages[0].map(entry)}</ul>
            {items.length === 0 && <p className="mt-6 text-muted">Nothing of that kind in this book.</p>}
          </div>
          <div className="spread-page">
            <div className="flex gap-2 flex-wrap" role="group" aria-label="Show">
              {(["all", "lines", "notes"] as const).map((v) => (
                <button key={v} type="button" aria-pressed={filter === v} onClick={() => setFilter(v)} className={`chip !py-1 !text-[13px]${filter === v ? " on" : ""}`}>
                  {v === "all" ? "All" : v === "lines" ? "Lines only" : "With notes"}
                </button>
              ))}
            </div>
            <ul className="mt-6 space-y-6">{pages[1].map(entry)}</ul>
          </div>
        </div>
      )}
    </>
  );
};

/** Says where the notes live: this device only, or the account. */
export const NotebookFootnote = () => {
  const row = useLiveQuery(() => db.meta.get("account"));
  if (row?.key === "account") {
    return <p className="text-sm text-muted mt-6">Saved to your account and synced across your devices.</p>;
  }
  return (
    <p className="text-sm text-muted mt-6">
      Saved on this device only.{" "}
      <Link href="/signup" className="text-amber-ink underline">
        Create an account
      </Link>{" "}
      to keep them everywhere.
    </p>
  );
};

export default Notebook;
