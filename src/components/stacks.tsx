"use client";

import { useLiveQuery } from "dexie-react-hooks";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import type { Book } from "@/lib/api";
import { db } from "@/lib/local-db";
import { byline } from "@/lib/look";
import { ROOMS, aisles, matches, roomsFor } from "@/lib/rooms";
import Cover from "./cover";
import Icon from "./icons";

type Found = { gutenbergId: number; title: string; authors: string[]; downloads: number; hasEpub: boolean };

const Stacks = ({ books, initialQuery }: { books: Book[]; initialQuery: string }) => {
  const router = useRouter();
  const [room, setRoom] = useState<string>("all");
  const [q, setQ] = useState(initialQuery);
  const [seenQuery, setSeenQuery] = useState(initialQuery);
  // The top search box sends people here with ?q=; follow it when it changes.
  if (initialQuery !== seenQuery) {
    setSeenQuery(initialQuery);
    setQ(initialQuery);
  }
  const query = q.trim();
  const inRoom = room === "all" ? books : books.filter((b) => roomsFor(b.subjects).some((r) => r.id === room));
  const shown = query ? inRoom.filter((b) => matches(b, query)) : inRoom;
  const groups = query || room !== "all" ? null : aisles(books);
  const roomsHere = ROOMS.filter((r) => books.some((b) => roomsFor(b.subjects).includes(r)));

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold">Browse the stacks</h1>
          <p className="text-muted mt-1">
            {books.length} books on the shelves, every one free and in the public domain.
          </p>
        </div>
        <form
          role="search"
          className="shell-search !max-w-sm w-full sm:w-auto"
          onSubmit={(e) => {
            e.preventDefault();
            router.replace(query ? `/stacks?q=${encodeURIComponent(query)}` : "/stacks");
          }}
        >
          <Icon name="ask" size={18} />
          <label htmlFor="stacks-q" className="sr-only">
            Ask the librarian for a title or author
          </label>
          <input id="stacks-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask the librarian for a title or author" />
        </form>
      </div>

      <div className="flex gap-2 overflow-x-auto mt-6 pb-1" role="tablist" aria-label="Rooms">
        {[{ id: "all", name: "All rooms" }, ...roomsHere].map((r) => (
          <button key={r.id} type="button" role="tab" aria-selected={room === r.id} onClick={() => setRoom(r.id)} className={`chip${room === r.id ? " on" : ""}`}>
            {r.name}
          </button>
        ))}
      </div>

      {groups ? (
        groups.map(({ room: r, books: bs }) => <Aisle key={r.id} title={r.aisle} blurb={r.blurb} books={bs} onWalk={() => setRoom(r.id)} />)
      ) : shown.length > 0 ? (
        <Aisle
          title={query ? `Matching “${query}”` : (ROOMS.find((r) => r.id === room)?.aisle ?? "")}
          blurb={`${shown.length} ${shown.length === 1 ? "book" : "books"}`}
          books={shown}
        />
      ) : (
        <p className="mt-8 text-muted">Nothing on our shelves matches that yet.</p>
      )}

      {query && <Gutenberg query={query} known={new Map(books.map((b) => [b.gutenbergId, b.id]))} />}
    </>
  );
};

const Aisle = ({ title, blurb, books, onWalk }: { title: string; blurb: string; books: Book[]; onWalk?: () => void }) => (
  <section className="mt-8">
    <div className="flex items-baseline justify-between gap-4 mb-3">
      <h2 className="font-serif text-xl font-semibold">
        {title} <span className="block sm:inline font-sans text-sm font-normal text-muted sm:ml-2">{blurb}</span>
      </h2>
      {onWalk && books.length > 0 && (
        <button type="button" onClick={onWalk} className="text-sm text-muted hover:text-ink inline-flex items-center gap-1 whitespace-nowrap">
          Walk this aisle <Icon name="arrow-right" size={16} />
        </button>
      )}
    </div>
    <div className="aisle">
      <ul className="flex gap-5 overflow-x-auto pb-4">
        {books.map((b) => (
          <li key={b.id} className="shrink-0">
            <Link href={`/books/${b.id}`} className="block group" aria-label={`${b.title} by ${byline(b.authors)}`}>
              <div className="transition-transform group-hover:-translate-y-1.5">
                <Cover book={b} width={118} height={160} />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
    <div className="plank" />
  </section>
);

/** Books not on our shelves yet, from the Project Gutenberg catalogue. */
const Gutenberg = ({ query, known }: { query: string; known: Map<number, number> }) => {
  const router = useRouter();
  const account = useLiveQuery(() => db.meta.get("account"));
  const signedIn = account?.key === "account";
  const [state, setState] = useState<{ q: string; status: "idle" | "loading" | "done" | "error"; results: Found[]; message?: string }>({
    q: "",
    status: "idle",
    results: [],
  });
  const [adding, setAdding] = useState<number | null>(null);
  const [addError, setAddError] = useState<string | null>(null);

  const search = async (e?: FormEvent) => {
    e?.preventDefault();
    setState({ q: query, status: "loading", results: [] });
    try {
      const res = await fetch(`/api/catalogue?q=${encodeURIComponent(query)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setState({ q: query, status: "done", results: data.results ?? [] });
    } catch (err) {
      setState({ q: query, status: "error", results: [], message: err instanceof Error && err.message ? err.message : "The catalogue is not answering." });
    }
  };

  const add = async (id: number) => {
    setAdding(id);
    setAddError(null);
    const res = await fetch("/api/books/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ gutenbergId: id }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setAdding(null);
    if (res?.ok && data.id) {
      router.push(`/books/${data.id}`);
      router.refresh();
    } else {
      setAddError(data.error ?? "We could not reach Bookworm. Check your connection and try again.");
    }
  };

  const fresh = state.q === query;
  return (
    <section className="mt-12 paper-card p-6">
      <div className="flex flex-wrap items-center gap-4">
        <span className="grid place-items-center w-11 h-11 rounded-xl bg-amber-soft text-amber-ink">
          <Icon name="catalogue" size={22} />
        </span>
        <div className="flex-1 min-w-52">
          <h2 className="font-serif text-lg font-semibold">Not on our shelves?</h2>
          <p className="text-sm text-muted">Search the 70,000 free books in the Project Gutenberg catalogue for “{query}”.</p>
        </div>
        <button type="button" onClick={() => void search()} disabled={state.status === "loading" && fresh} className="rounded-xl bg-ink text-cream text-sm font-medium px-4 py-2.5 disabled:opacity-60">
          {state.status === "loading" && fresh ? "Searching the catalogue…" : "Search the catalogue"}
        </button>
      </div>

      {fresh && state.status === "error" && (
        <p role="alert" className="mt-4 rounded-lg bg-[#fbe4df] text-[#8a2a1c] px-4 py-3 text-sm">
          {state.message}
        </p>
      )}
      {addError && (
        <p role="alert" className="mt-4 rounded-lg bg-[#fbe4df] text-[#8a2a1c] px-4 py-3 text-sm">
          {addError}
        </p>
      )}
      {fresh && state.status === "done" && (
        <ul className="mt-5 ruled">
          {state.results.length === 0 && <li className="py-3 text-sm text-muted">The catalogue found nothing for that.</li>}
          {state.results.map((r) => {
            const here = known.get(r.gutenbergId);
            return (
              <li key={r.gutenbergId} className="flex items-center gap-4 py-3">
                <Icon name="book" size={20} className="text-muted shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-serif font-semibold truncate">{r.title}</p>
                  <p className="text-sm text-muted truncate">{byline(r.authors)}</p>
                </div>
                {here ? (
                  <Link href={`/books/${here}`} className="text-sm text-amber-ink font-medium">
                    On the shelf
                  </Link>
                ) : !r.hasEpub ? (
                  <span className="text-xs text-muted">No e-book file</span>
                ) : signedIn ? (
                  <button type="button" disabled={adding !== null} onClick={() => void add(r.gutenbergId)} className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-sm hover:bg-amber-soft disabled:opacity-60">
                    <Icon name="plus" size={16} />
                    {adding === r.gutenbergId ? "Shelving it…" : "Add to the library"}
                  </button>
                ) : (
                  <Link href="/signin" className="text-sm text-amber-ink font-medium">
                    Sign in to add
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

export default Stacks;
