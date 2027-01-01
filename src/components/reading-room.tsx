"use client";

import { useLiveQuery } from "dexie-react-hooks";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import type { Book } from "@/lib/api";
import { openCompanionOnArrival } from "@/lib/companion";
import { dayOf, db, live } from "@/lib/local-db";
import { byline, lookFor } from "@/lib/look";
import Cover from "./cover";
import Icon from "./icons";

const WORDS_PER_PAGE = 275;

function greeting(hour: number) {
  if (hour < 5) return "Up late";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

// The hour only matters in the browser; the server renders a neutral greeting.
const useHour = () =>
  useSyncExternalStore(
    () => () => {},
    () => new Date().getHours(),
    () => -1,
  );

// Today as a local date string; stable within the day, empty on the server.
const useToday = () =>
  useSyncExternalStore(
    () => () => {},
    () => dayOf(Date.now()),
    () => "",
  );

/** The 14 local days ending today, oldest first. */
function lastDays(today: string, n = 14): string[] {
  if (!today) return [];
  const [y, m, d] = today.split("-").map(Number);
  return Array.from({ length: n }, (_, i) => dayOf(new Date(y, m - 1, d - (n - 1 - i), 12).getTime()));
}

const ReadingRoom = ({ books }: { books: Book[] }) => {
  const hour = useHour();
  const today = useToday();
  const account = useLiveQuery(() => db.meta.get("account"));
  const places = useLiveQuery(() => db.places.orderBy("updatedAt").reverse().toArray());
  const notes = useLiveQuery(() => db.highlights.orderBy("updatedAt").reverse().filter(live).limit(3).toArray());
  const reads = useLiveQuery(() => db.reads.toArray());
  const labels = useLiveQuery(() => db.books.toArray());

  const name = account?.key === "account" ? account.value.name.split(" ")[0] : "";
  const current = places?.[0];
  const byId = new Map(books.map((b) => [b.id, b]));
  const currentBook = current ? byId.get(current.bookId) : undefined;

  // This month's reading log, from this device.
  const month = today.slice(0, 7);
  const monthReads = month ? (reads ?? []).filter((r) => r.day.startsWith(month)) : [];
  const monthBooks = new Set(monthReads.map((r) => r.bookId)).size;
  const pages = Math.round(monthReads.reduce((n, r) => n + r.words, 0) / WORDS_PER_PAGE);
  const readDays = new Set((reads ?? []).map((r) => r.day));
  const fortnight = lastDays(today);
  const daysRead = fortnight.filter((d) => readDays.has(d)).length;
  const monthName = today ? new Date(`${today}T12:00:00`).toLocaleString("en-GB", { month: "long" }) : "";

  const started = (places ?? []).filter((p) => byId.has(p.bookId));
  const titleOf = (id: number) => labels?.find((l) => l.bookId === id)?.title ?? byId.get(id)?.title ?? "A book";

  return (
    <div className="grid xl:grid-cols-[minmax(0,1fr)_320px] gap-7">
      <div className="min-w-0">
        <p className="text-sm text-muted">
          {hour < 0 ? "Welcome back" : greeting(hour)}
          {name && `, ${name}`}. Your chair is waiting.
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold mt-1">{current ? "Pick up where you left off" : "Choose your first book"}</h1>

        {current && currentBook ? (
          <div className="wall relative mt-5 rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row gap-6 overflow-hidden">
            <Cover book={currentBook} width={132} height={186} ribbon />
            <div className="flex-1 min-w-0">
              <p className="label !text-sky">
                Bookmarked at chapter {current.chapter} of {current.chapterCount}
              </p>
              <h2 className="font-serif text-3xl font-semibold mt-2 text-cream">{currentBook.title}</h2>
              <p className="text-sky mt-1">
                {byline(currentBook.authors)} · {current.chapterTitle}
              </p>
              <div className="flex items-center gap-3 mt-5 max-w-md">
                <div className="flex-1 h-1.5 rounded-full bg-white/15">
                  <div className="h-full rounded-full bg-amber" style={{ width: `${Math.round((current.chapter / current.chapterCount) * 100)}%` }} />
                </div>
                <span className="text-xs text-sky tabular-nums">{Math.round((current.chapter / current.chapterCount) * 100)}%</span>
              </div>
              <div className="flex flex-wrap gap-3 mt-6">
                <Link href={`/books/${current.bookId}/read/${current.chapter}`} className="inline-flex items-center gap-2 rounded-xl bg-amber text-ink font-medium px-5 py-3">
                  <Icon name="book-open" size={18} />
                  Open the book
                </Link>
                {current.chapter > 1 && (
                  <Link
                    href={`/books/${current.bookId}/read/${current.chapter}`}
                    onClick={() => openCompanionOnArrival("recap")}
                    className="inline-flex items-center gap-2 rounded-xl bg-white/10 text-cream px-5 py-3 hover:bg-white/15"
                  >
                    <Icon name="sparkles" size={18} />
                    Recap so far
                  </Link>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="paper-card mt-5 p-7 flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <span className="grid place-items-center w-14 h-14 rounded-2xl bg-amber-soft text-amber-ink">
              <Icon name="lamp" size={28} />
            </span>
            <div className="flex-1">
              <p className="font-serif text-xl font-semibold">The lamp is on and the shelves are full.</p>
              <p className="text-muted mt-1">Walk the stacks and pull out something that catches your eye.</p>
            </div>
            <Link href="/stacks" className="rounded-xl bg-ink text-cream font-medium px-5 py-3">
              Browse the stacks
            </Link>
          </div>
        )}

        <div className="flex items-end justify-between mt-10 mb-3">
          <h2 className="font-serif text-xl font-semibold">On your shelf</h2>
          <Link href="/shelf" className="text-sm text-muted hover:text-ink inline-flex items-center gap-1">
            Whole bookcase <Icon name="arrow-right" size={16} />
          </Link>
        </div>
        <div className="case light">
          <div className="bay">
            <div className="flex items-end gap-1.5 min-h-[230px] overflow-x-auto pt-10 px-2">
              <span className="bookend mr-2" aria-hidden />
              {(started.length ? started : books.slice(0, 6).map((b) => ({ bookId: b.id, chapter: 0, chapterCount: b.chapterCount }))).map((p) => {
                const b = byId.get(p.bookId);
                if (!b) return null;
                const look = lookFor(b.id, b.wordCount);
                const pct = p.chapter ? Math.round((p.chapter / p.chapterCount) * 100) : 0;
                const long = b.title.length > 20;
                return (
                  <div key={b.id} className="relative">
                    {pct > 0 && <span className="badge">{pct >= 100 ? "✓" : `${pct}%`}</span>}
                    <Link
                      href={p.chapter ? `/books/${b.id}/read/${p.chapter}` : `/books/${b.id}`}
                      className="spine"
                      style={{ background: look.background, color: look.color, height: look.height - 20, width: long ? Math.max(look.width, 58) : look.width }}
                      aria-label={`${b.title}${pct ? `, ${pct}% read` : ""}`}
                    >
                      <span className={long ? "title wrap" : "title"} style={{ fontSize: long ? 12 : 13 }}>
                        {b.title}
                      </span>
                    </Link>
                  </div>
                );
              })}
              <div className="flex-1" />
              <span className="plant" aria-hidden />
            </div>
          </div>
          <div className="plank" />
        </div>
        {!started.length && <p className="text-sm text-muted mt-5">Books you start will stand here, with how far along you are.</p>}
      </div>

      <aside className="space-y-5">
        <section className="paper-card p-5">
          <p className="label">Your reading log · {monthName}</p>
          <dl className="grid grid-cols-3 text-center mt-4">
            <Stat n={monthBooks} label={monthBooks === 1 ? "book" : "books"} />
            <Stat n={pages} label="pages" />
            <LinesKept month={month} />
          </dl>
          <div className="flex gap-1 mt-5" aria-label={`Read on ${daysRead} of the last 14 days`}>
            {fortnight.map((d) => (
              <span key={d} title={d} className={`flex-1 h-5 rounded ${readDays.has(d) ? "bg-amber" : "bg-line"}`} />
            ))}
          </div>
          <p className="text-xs text-muted mt-2">Read on {daysRead} of the last 14 days · on this device</p>
        </section>

        <section className="paper-card overflow-hidden">
          <div className="flex items-center justify-between px-5 pt-4 pb-2">
            <p className="label">From your notebook</p>
            <Link href="/notebook" className="text-sm text-amber-ink font-medium">
              Open
            </Link>
          </div>
          {notes && notes.length > 0 ? (
            <ul className="ruled">
              {notes.map((h) => (
                <li key={h.id}>
                  <Link href={`/books/${h.bookId}/read/${h.chapter}#b${h.startBlock}`} className="block px-5 py-3 hover:bg-amber-soft/50">
                    <p className="font-serif italic text-[15px] leading-snug line-clamp-2">“{h.quote}”</p>
                    {h.note && <p className="text-sm mt-1 line-clamp-2">{h.note}</p>}
                    <p className="text-xs text-muted mt-1">{titleOf(h.bookId)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 pb-5 text-sm text-muted">Lines you highlight while reading will gather here.</p>
          )}
        </section>
      </aside>
    </div>
  );
};

const Stat = ({ n, label }: { n: number; label: string }) => (
  <div>
    <dt className="sr-only">{label}</dt>
    <dd className="font-serif text-3xl font-semibold">{n}</dd>
    <p className="text-xs text-muted" aria-hidden>
      {label}
    </p>
  </div>
);

/** Highlights made this month. */
const LinesKept = ({ month }: { month: string }) => {
  const start = month ? new Date(`${month}-01T00:00:00`).getTime() : Number.MAX_SAFE_INTEGER;
  const n = useLiveQuery(() => db.highlights.where("updatedAt").aboveOrEqual(start).filter(live).count(), [start]) ?? 0;
  return <Stat n={n} label="lines kept" />;
};

export default ReadingRoom;
